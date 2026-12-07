import { useEffect, useId, useRef, useState } from 'react'
import { isBuildIdentityMatch, parseBuildInfo } from '../../../scripts/build-info.mjs'
import type { BuildInfo } from '../../../scripts/build-info.mjs'
import { requestBuildInfo } from './feedback/client'

declare const __BM_BUILD_INFO__: unknown

export function BuildVersion() {
  const panelId = useId()
  const titleId = useId()
  const [identity, setIdentity] = useState<BuildInfo | null>()
  const [expanded, setExpanded] = useState(false)
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const request = new AbortController()
    requestBuildInfo(request.signal).then(value => {
      if (!request.signal.aborted) {
        setIdentity(isBuildIdentityMatch(value, __BM_BUILD_INFO__) ? parseBuildInfo(value) : null)
      }
    }).catch(() => {
      if (!request.signal.aborted) setIdentity(null)
    })
    return () => request.abort()
  }, [])

  const label = identity ? 'v' + identity.productVersion : identity === undefined ? '버전 확인 중' : '버전 확인 불가'
  return <div className="build-version">
    <button type="button" className="build-version-trigger" popoverTarget={panelId}
      aria-label={'빌드 정보 (' + label + ')'} aria-haspopup="dialog" aria-controls={panelId} aria-expanded={expanded}>
      {label}
    </button>
    <div id={panelId} className="build-version-panel" popover="auto" role="dialog" aria-labelledby={titleId}
      onToggle={event => {
        const open = event.currentTarget.matches(':popover-open')
        setExpanded(open)
        if (open) close.current?.focus({ preventScroll: true })
      }}>
      <div className="build-version-head">
        <h2 id={titleId}>빌드 정보</h2>
        <button ref={close} type="button" popoverTarget={panelId} popoverTargetAction="hide">닫기</button>
      </div>
      <dl>
        <dt>제품 버전</dt><dd>{identity?.productVersion ?? 'UNKNOWN'}</dd>
        <dt>앱</dt><dd>{identity ? identity.app === 'HUB' ? 'Benchmark Hub' : 'Tiptap 문서 편집기' : 'UNKNOWN'}</dd>
        <dt>빌드 모드</dt><dd>{identity?.buildMode ?? 'UNKNOWN'}</dd>
        <dt>소스 리비전</dt><dd><code>{identity?.sourceRevision ?? 'UNKNOWN'}</code></dd>
        <dt>엔진 패키지</dt><dd>{identity ? identity.engineVersion ?? '해당 없음' : 'UNKNOWN'}</dd>
      </dl>
    </div>
  </div>
}
