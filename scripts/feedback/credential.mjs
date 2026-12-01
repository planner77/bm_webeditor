import { createHash } from 'node:crypto'
import { feedbackRecord, feedbackRepo } from '../../packages/contracts/src/feedback.mts'

const scope = { administration: 'read', issues: 'write', metadata: 'read' }
const sha = bytes => createHash('sha256').update(bytes).digest('hex')
const blocked = () => { throw Object.assign(new Error('CREDENTIAL'), { code: 'CREDENTIAL' }) }

export function enrolledCredential(enrollment, actor, token) {
  if (!feedbackRecord(enrollment, ['schemaVersion', 'repository', 'actor', 'actorId', 'tokenSha256', 'permissions']) ||
      enrollment.schemaVersion !== 1 || enrollment.repository !== feedbackRepo || enrollment.actor !== actor ||
      !Number.isSafeInteger(enrollment.actorId) || enrollment.actorId <= 0 ||
      !feedbackRecord(enrollment.permissions, Object.keys(scope)) ||
      Object.keys(scope).some(key => enrollment.permissions[key] !== scope[key]) ||
      typeof token !== 'string' || !/^github_pat_[A-Za-z0-9_]{20,300}$/.test(token) || enrollment.tokenSha256 !== sha(token)) blocked()
  return { actorId: enrollment.actorId, token }
}
