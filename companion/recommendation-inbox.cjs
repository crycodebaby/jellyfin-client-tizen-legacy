'use strict';

const { randomUUID } = require('node:crypto');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const retention = 30 * day;
const retryGrace = day;
const recipientDailyLimit = 12;
const senderDailyLimit = 6;

function assertIdentifiers(...values) {
  if (values.some(value => typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_.-]{0,79}$/.test(value))) {
    throw new TypeError('invalid inbox identifier');
  }
}

// Internal storage. The caller must authenticate identities and authorize media
// access before performing any request or exposing any of these records.
function openRecommendationInbox(databasePath, { clock = Date.now } = {}) {
  if (typeof databasePath !== 'string' || !path.isAbsolute(databasePath)) {
    throw new TypeError('absolute inbox database path required');
  }

  const db = new DatabaseSync(databasePath, { enableForeignKeyConstraints: true });
  try {
    db.exec(`
      PRAGMA busy_timeout = 2000;
      CREATE TABLE IF NOT EXISTS recommendations (
        id TEXT PRIMARY KEY NOT NULL,
        server_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        recipient_id TEXT NOT NULL,
        film_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        expires_at INTEGER NOT NULL,
        acknowledged_at INTEGER
      );
      CREATE INDEX IF NOT EXISTS recommendation_recipient
        ON recommendations (server_id, recipient_id, acknowledged_at, created_at, id);
      CREATE INDEX IF NOT EXISTS recommendation_dispatch_window
        ON recommendations (server_id, recipient_id, created_at, sender_id);
      CREATE INDEX IF NOT EXISTS recommendation_duplicate
        ON recommendations (server_id, sender_id, recipient_id, film_id, created_at);
      CREATE INDEX IF NOT EXISTS recommendation_expiry ON recommendations (expires_at);
      CREATE TABLE IF NOT EXISTS recommendation_operations (
        server_id TEXT NOT NULL,
        sender_id TEXT NOT NULL,
        operation_id TEXT NOT NULL,
        recommendation_id TEXT NOT NULL REFERENCES recommendations (id) ON DELETE CASCADE,
        outcome TEXT NOT NULL CHECK (outcome IN ('sent', 'already-suggested')),
        PRIMARY KEY (server_id, sender_id, operation_id)
      );
      CREATE INDEX IF NOT EXISTS recommendation_operation_record
        ON recommendation_operations (recommendation_id);
    `);

    const previousOperation = db.prepare(`
      SELECT r.recipient_id AS recipientId, r.film_id AS filmId, o.outcome
      FROM recommendation_operations o
      JOIN recommendations r ON r.id = o.recommendation_id
      WHERE o.server_id = ? AND o.sender_id = ? AND o.operation_id = ?
    `);
    const duplicate = db.prepare(`
      SELECT id FROM recommendations
      WHERE server_id = ? AND sender_id = ? AND recipient_id = ? AND film_id = ?
        AND expires_at > ? AND created_at >= ?
      ORDER BY created_at DESC, id LIMIT 1
    `);
    const insertRecommendation = db.prepare(`
      INSERT INTO recommendations (id, server_id, sender_id, recipient_id, film_id, created_at, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertOperation = db.prepare(`
      INSERT INTO recommendation_operations
        (server_id, sender_id, operation_id, recommendation_id, outcome) VALUES (?, ?, ?, ?, ?)
    `);
    const recentSends = db.prepare(`
      SELECT COUNT(*) AS recipientsTotal, COUNT(CASE WHEN sender_id = ? THEN 1 END) AS senderTotal
      FROM recommendations
      WHERE server_id = ? AND recipient_id = ? AND created_at > ?
    `);
    const listRecipient = db.prepare(`
      SELECT id, sender_id AS senderId, film_id AS filmId,
        created_at AS createdAt, acknowledged_at AS acknowledgedAt
      FROM recommendations
      WHERE server_id = ? AND recipient_id = ? AND expires_at > ?
        AND rowid > ? AND (? = 0 OR acknowledged_at IS NULL)
      ORDER BY rowid
    `);
    const cursorRecord = db.prepare('SELECT rowid AS position FROM recommendations WHERE server_id = ? AND recipient_id = ? AND id = ?');
    const selectRecord = db.prepare(`
      SELECT id, sender_id AS senderId, film_id AS filmId,
        created_at AS createdAt, acknowledged_at AS acknowledgedAt
      FROM recommendations WHERE server_id = ? AND recipient_id = ? AND id = ? AND expires_at > ?
    `);
    const markAcknowledged = db.prepare(`
      UPDATE recommendations SET acknowledged_at = COALESCE(acknowledged_at, ?)
      WHERE server_id = ? AND recipient_id = ? AND id = ? AND expires_at > ?
    `);
    const purge = db.prepare('DELETE FROM recommendations WHERE expires_at <= ?');

    function operationOutcome({ serverId, senderId, recipientId, filmId, operationId }) {
      assertIdentifiers(serverId, senderId, recipientId, filmId, operationId);
      const previous = previousOperation.get(serverId, senderId, operationId);
      if (!previous) { return null; }
      return previous.recipientId === recipientId && previous.filmId === filmId ? previous.outcome : 'conflict';
    }

    function submit({ serverId, senderId, recipientId, filmId, operationId }) {
      assertIdentifiers(serverId, senderId, recipientId, filmId, operationId);
      if (senderId === recipientId) { throw new TypeError('recipient must differ from sender'); }
      const now = clock();
      db.exec('BEGIN IMMEDIATE');
      try {
        let outcome = operationOutcome({ serverId, senderId, recipientId, filmId, operationId });
        if (!outcome) {
          const existing = duplicate.get(serverId, senderId, recipientId, filmId, now, now - hour);
          const counts = existing ? null : recentSends.get(senderId, serverId, recipientId, now - day);
          if (counts && (counts.recipientsTotal >= recipientDailyLimit || counts.senderTotal >= senderDailyLimit)) {
            outcome = 'busy';
          } else {
            const id = existing ? existing.id : randomUUID();
            outcome = existing ? 'already-suggested' : 'sent';
            if (!existing) { insertRecommendation.run(id, serverId, senderId, recipientId, filmId, now, now + retention); }
            insertOperation.run(serverId, senderId, operationId, id, outcome);
          }
        }
        db.exec('COMMIT');
        return outcome;
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }

    function listForRecipient(serverId, recipientId, { after = null, unread = false } = {}) {
      assertIdentifiers(serverId, recipientId);
      if (after !== null) { assertIdentifiers(after); }
      const cursor = after === null ? { position: 0 } : cursorRecord.get(serverId, recipientId, after);
      if (!cursor) { return null; }
      return listRecipient.all(serverId, recipientId, clock(), cursor.position, unread ? 1 : 0).map(record => ({ ...record }));
    }

    function acknowledge(serverId, recipientId, id) {
      assertIdentifiers(serverId, recipientId, id);
      const now = clock();
      return markAcknowledged.run(now, serverId, recipientId, id, now).changes === 1;
    }

    function findForRecipient(serverId, recipientId, id) {
      assertIdentifiers(serverId, recipientId, id);
      return selectRecord.get(serverId, recipientId, id, clock());
    }

    return {
      submit, operationOutcome,
      listForRecipient,
      findForRecipient,
      acknowledge,
      purgeExpired: () => purge.run(clock() - retryGrace).changes,
      close: () => db.close()
    };
  } catch (error) {
    db.close();
    throw error;
  }
}

module.exports = { openRecommendationInbox };
