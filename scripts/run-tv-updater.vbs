Option Explicit
Dim shell, args
Set shell = CreateObject("WScript.Shell")
Set args = WScript.Arguments
If args.Count <> 3 Then WScript.Quit 2
WScript.Quit shell.Run(Quote(args(0)) & " " & Quote(args(1)) & " " & Quote(args(2)), 0, True)

Function Quote(value)
  Quote = Chr(34) & value & Chr(34)
End Function
