import type {Ref, ReactElement} from 'react'
export type Content = {kind:'markdown',source:string} |
  {kind:'rich',document:{format:'bm.document',schemaVersion:1|2,blocks:Record<string,unknown>[]}}
export interface HostServices {
  negotiate(offer:{versions:readonly [1],capabilities:readonly ['assist']},
    signal:AbortSignal):Promise<{version:number,capabilities:readonly string[]}>
  assist?(input:{key:string,rev:number,body:string},signal:AbortSignal):Promise<string>
}
export interface Host {
  documentVersions?:readonly (1|2)[]
  load(key:string, signal:AbortSignal):Promise<{key:string,rev:number,readOnly:boolean,content:Content,
    assets?:{id:string,mediaType:string,byteLength:number,sha256:string}[]}>
  save?(change:{key:string,baseRev:number,requestId:string,content:Content},signal:AbortSignal):Promise<{rev:number}>
  assist?(input:{body:string},signal:AbortSignal):Promise<string>
  services?:HostServices
  resolveAsset?(id:string,signal:AbortSignal):Promise<Blob>
  fullscreen?:boolean
}
export interface EditorHandle {
  focus():void
  load(key:string):Promise<boolean>
  requestSave():Promise<boolean>
  getSnapshot():Content|null
  destroy():void
}
export type PublicEvent='bm-ready'|'bm-change'|'bm-saved'|'bm-error'|'bm-conflict'
export declare function BMEditor(props:{host:Host,documentKey:string,ref?:Ref<EditorHandle>,
  readOnly?:boolean,onEvent?:(type:PublicEvent,detail:{seq?:number,dirty?:boolean,rev?:number,code?:string})=>void}):ReactElement
export interface BMElement extends HTMLElement, EditorHandle {
  host:Host
  documentKey:string
  focus(options?:FocusOptions):void
}
declare global {interface HTMLElementTagNameMap {'bm-editor':BMElement}}
