Option Explicit
Dim shell, args, result
Set shell = CreateObject("WScript.Shell")
Set args = WScript.Arguments
If args.Count <> 3 Then WScript.Quit 2
On Error Resume Next
result = shell.Run(Quote(args(0)) & " " & Quote(args(1)) & " " & Quote(args(2)), 0, True)
If Err.Number <> 0 Then WScript.Quit 3
WScript.Quit result

Function Quote(value)
  Quote = Chr(34) & value & Chr(34)
End Function
