# AGENTS.md — Contexto del Proyecto

## Autorizaciones

- El asistente está autorizado a ejecutar tareas de git: commits, push, creación y modificación de archivos.
- Las **eliminaciones** o **reemplazos** de archivos deben ser consultadas al usuario antes de ejecutarse.

## Reglas de comportamiento (obligatorias)

- Ejecuta **SOLO** lo que el usuario indique de forma explícita. Está prohibido ejecutar tareas no solicitadas.
- Mantente estrictamente en el tema/spec que el usuario está analizando en ese momento.
- **NO** refieras ni traigas al contexto otras specs o temas que no estén siendo analizados, salvo que el usuario lo pida expresamente.
- No saltes de una spec a otra ni mezcles referencias externas no analizadas en el momento: eso rompe la secuencia de trabajo del usuario.
- Si introduces información fuera del tema actual, es un error; vuelve al tema que el usuario marcó.
