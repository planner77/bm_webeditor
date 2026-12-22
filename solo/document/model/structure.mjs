import schema from '../schema/bm-v1.schema.json' with {type:'json'}

import second from '../schema/bm-v2.schema.json' with {type:'json'}

export const limits = Object.freeze({bytes:3200000, depth:32, nodes:100000, cells:50000, text:500000})

export class ModelError extends Error {
  constructor(code, path) {
    super(code + ' at ' + path)
    this.code = code
    this.path = path
  }
}

export function fail(code, path) {
  throw new ModelError(code, path)
}

// Only the vocabulary used by this bundled schema. No external schemas or code generation.
const versions = [null,schema.$defs,second.$defs].map(value=>structuredClone(value))
const patterns = new Map()
const keywords = new Set(['$ref','oneOf','const','enum','type','required','properties',
  'additionalProperties','minProperties','maxItems','minItems','items','pattern',
  'minLength','maxLength','minimum','maximum'])
function prepare(rule) {
  if (Object.keys(rule).some(k => !keywords.has(k))) throw Error('Unsupported schema keyword')
  if (rule.pattern) patterns.set(rule, new RegExp(rule.pattern, 'u'))
  if (rule.items) prepare(rule.items)
  if (rule.properties) {
    if (rule.additionalProperties !== false) throw Error('Expected closed schema')
    Object.values(rule.properties).forEach(prepare)
  }
  rule.oneOf?.forEach(prepare)
}
for(const definitions of versions.slice(1))Object.values(definitions).forEach(prepare)

function resolve(rule,definitions) {
  return rule.$ref ? definitions[rule.$ref.slice('#/$defs/'.length)] : rule
}

// Variants have disjoint type/kind tags or are the number/null width pair.
function variant(rule, value, path,definitions) {
  const options = rule.oneOf.map(option=>resolve(option,definitions))
  if (options[0].type === 'integer') return options[value === null ? 1 : 0]
  const key = options[0].properties.type ? 'type' : 'kind'
  const actual = value && Object.getOwnPropertyDescriptor(value, key)?.value
  const selected = options.find(option => {
    const tag = option.properties[key]
    return tag.enum ? tag.enum.includes(actual) : tag.const === actual
  })
  if (!selected) fail('VARIANT', path + '.' + key)
  return selected
}

function checkContainer(value, path, array) {
  if (!value || typeof value !== 'object' || Array.isArray(value) !== array) fail('TYPE', path)
  const proto = Object.getPrototypeOf(value)
  if (array ? proto !== Array.prototype : proto !== null && proto !== Object.prototype) fail('TYPE', path)
  const keys = Reflect.ownKeys(value)
  if (array && keys.length !== value.length + 1) fail('JSON', path)
  for (const key of keys) {
    if (array && key === 'length') continue
    const descriptor = Object.getOwnPropertyDescriptor(value, key)
    if (typeof key !== 'string' || !descriptor.enumerable || !Object.hasOwn(descriptor, 'value') ||
        (array && (Number(key) >= value.length || !/^(0|[1-9]\d*)$/.test(key)))) fail('JSON', path)
  }
}

export function structure(value, root, version=1) {
  const definitions=versions[version]
  let nodes = 0
  let units = 0
  function visit(rule, v, path, depth) {
    rule = resolve(rule,definitions)
    if (rule.oneOf) rule = variant(rule, v, path,definitions)
    if (Object.hasOwn(rule, 'const')) {
      if (v !== rule.const) fail(path.endsWith('.schemaVersion') ? 'VERSION' : 'CONST', path)
      return
    }
    if (rule.enum) {
      if (!rule.enum.includes(v)) fail('ENUM', path)
      return
    }
    switch (rule.type) {
      case 'array':
        if (!Array.isArray(v)) fail('TYPE', path)
        if (v.length < rule.minItems || v.length > rule.maxItems) fail('COUNT', path)
        checkContainer(v, path, true)
        v.forEach((item, i) => visit(rule.items, item, path + '[' + i + ']', depth))
        break
      case 'object': {
        if (rule === definitions.document) depth = 0
        if (++depth > limits.depth) fail('DEPTH', path)
        if (rule !== definitions.file && rule !== definitions.asset && rule !== definitions.rich &&
            rule !== definitions.markdown && ++nodes > limits.nodes) fail('NODES', path)
        checkContainer(v, path, false)
        const keys = Object.keys(v)
        for (const key of rule.required) if (!Object.hasOwn(v, key)) fail('REQUIRED', path + '.' + key)
        if (keys.length < (rule.minProperties ?? 0)) fail('REQUIRED', path)
        for (const key of keys) {
          if (!Object.hasOwn(rule.properties, key)) fail('FIELD', path)
          visit(rule.properties[key], v[key], path + '.' + key, depth)
        }
        break
      }
      case 'string':
        if (typeof v !== 'string') fail('TYPE', path)
        units += v.length
        if (units > limits.bytes) fail('BYTES', path)
        if (!v.isWellFormed() || v.includes('\0')) fail('UNICODE', path)
        if (v.length < rule.minLength || v.length > rule.maxLength) fail('LENGTH', path)
        if (rule.pattern && !patterns.get(rule).test(v)) fail('PATTERN', path)
        break
      case 'integer':
        if (!Number.isSafeInteger(v) || v < rule.minimum || v > rule.maximum) fail('RANGE', path)
        break
      case 'boolean':
        if (typeof v !== 'boolean') fail('TYPE', path)
        break
      default: throw Error('Unknown schema rule')
    }
  }
  visit(definitions[root], value, '$', 0)
  if (new TextEncoder().encode(JSON.stringify(value)).byteLength > limits.bytes) fail('BYTES', '$')
}
