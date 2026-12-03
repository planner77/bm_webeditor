import type { SnapshotScope } from '@bm/contracts'
import { EditorView } from './editor-view'
import { NativeDocument } from './native'
import type { Events } from './native'

const create = (scope: SnapshotScope, events: Events) => new NativeDocument(scope, events)

export function DocumentEditor({ scope }: { scope: SnapshotScope }) {
  return <EditorView scope={scope} create={create} />
}
