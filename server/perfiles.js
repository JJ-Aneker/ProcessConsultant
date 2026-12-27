// Perfiles de inferencia de aplicación de Bedrock, uno por empresa.
// Se crean copiando el perfil del modelo actual (p. ej. eu.anthropic.claude-sonnet-5-5) y
// con las etiquetas app=nagare y nagare-empresa=<id>. Las llamadas de la empresa van por él
// (ver consumo.js) y AWS separa su gasto por esas etiquetas en Cost Explorer, una vez
// activadas como etiquetas de asignación de costes en Billing.
// Permisos del usuario IAM: bedrock:GetInferenceProfile, CreateInferenceProfile,
// DeleteInferenceProfile y TagResource, e InvokeModel sobre los perfiles de aplicación.
import { BedrockClient, GetInferenceProfileCommand, CreateInferenceProfileCommand, DeleteInferenceProfileCommand } from '@aws-sdk/client-bedrock'
import { modelId, isMock, credencialesOk } from './bedrock.js'

let client = null
const cliente = () => {
  if (!client) {
    client = new BedrockClient({
      region: process.env.AWS_REGION || 'eu-south-2',
      credentials: { accessKeyId: process.env.AWS_ACCESS_KEY_ID, secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY }
    })
  }
  return client
}

export class PerfilError extends Error {}

const explicar = (e) => {
  if (e.name === 'AccessDeniedException') {
    return new PerfilError(`El usuario de AWS de Nagare no tiene permiso para gestionar perfiles de inferencia (${e.message.match(/bedrock:\w+/)?.[0] || 'bedrock:*InferenceProfile'}). Añádelo a su política en IAM.`)
  }
  return new PerfilError(`AWS: ${e.message}`)
}

/** Crea el perfil de una empresa para el modelo actual. Devuelve { arn, modelo }. */
export async function crearPerfil(empresa) {
  if (isMock()) throw new PerfilError('Con BEDROCK_MOCK=true no se crean perfiles: no se llama a AWS.')
  if (!credencialesOk()) throw new PerfilError('Faltan las credenciales de AWS en el servidor.')
  const modelo = modelId()
  try {
    const base = await cliente().send(new GetInferenceProfileCommand({ inferenceProfileIdentifier: modelo }))
    const r = await cliente().send(new CreateInferenceProfileCommand({
      // Nombre único: al cambiar de modelo se crea otro
      inferenceProfileName: `nagare-${empresa}-${Date.now().toString(36)}`.slice(0, 64),
      // AWS solo admite letras, números y «: . _ -» con espacios sueltos
      description: `Nagare empresa ${empresa} modelo ${modelo}`.replace(/[^0-9a-zA-Z:. _-]/g, '').slice(0, 200),
      modelSource: { copyFrom: base.inferenceProfileArn },
      tags: [{ key: 'app', value: 'nagare' }, { key: 'nagare-empresa', value: empresa }]
    }))
    return { arn: r.inferenceProfileArn, modelo }
  } catch (e) {
    throw explicar(e)
  }
}

/** Borra un perfil en AWS. Si ya no existe, no es un error. */
export async function borrarPerfil(arn) {
  if (!arn || isMock()) return
  try {
    await cliente().send(new DeleteInferenceProfileCommand({ inferenceProfileIdentifier: arn }))
  } catch (e) {
    if (e.name === 'ResourceNotFoundException') return
    throw explicar(e)
  }
}
