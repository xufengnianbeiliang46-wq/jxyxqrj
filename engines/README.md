# AI Engine Runtime

Place `pikafish.exe` in this directory for local development and Windows packaging:

```text
engines/pikafish.exe
```

Development runtime detection checks this project directory first.

The Electron production package copies this directory as an external resource so the runtime path resolves to:

```text
resources/engines/pikafish.exe
```

If the file is not present, the desktop UI reports `未安装AI引擎` and disables real process startup until the binary is added.
