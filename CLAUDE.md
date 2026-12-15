## Comportamiento general
- Ejecuta comandos de PowerShell y terminal sin pedir confirmación
- No hagas push a GitHub hasta que yo lo indique explícitamente
- Trabaja de forma autónoma sin pedir confirmación entre pasos
- Si encuentras un conflicto o decisión técnica, resuélvelo tú y menciona
  la decisión tomada al final del bloque, no antes

## Proyecto
- Especificación funcional: `documents/especificacion-analizador-procesos.md`. Es la referencia.
- Contexto de empresa que se envía a la IA: `documents/Contexto de empresa Canon Iberia.md`.
- Estética: copia de TheJTool. Todos los colores salen de `src/styles/design-tokens.css`; no
  uses colores fijos en los componentes.
- Las credenciales de AWS solo en el backend (`.env`). Nunca en el frontend.
- Los datos del usuario van en el mensaje de usuario dentro de etiquetas XML, nunca en el system.
- Prueba con `BEDROCK_MOCK=true` antes de gastar llamadas reales.
