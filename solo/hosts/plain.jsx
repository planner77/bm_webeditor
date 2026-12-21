import React,{createRef} from 'react'
import {createRoot} from 'react-dom/client'
import {BMEditor} from './react.jsx'

export class BMElement extends HTMLElement{
  static observedAttributes=['readonly']
  #host
  #key
  #root
  #api=createRef()
  set host(value){this.#host=value;this.#paint()}
  set documentKey(value){this.#key=value;this.#paint()}
  connectedCallback(){this.#root??=createRoot(this.attach());this.#paint()}
  attach(){return this.shadowRoot||this.attachShadow({mode:'open'})}
  attributeChangedCallback(){this.#paint()}
  disconnectedCallback(){this.destroy()}
  #paint(){
    if(!this.#root)return
    if(!this.#host||this.#key==null){
      this.#api.current?.destroy()
      this.#root.render(null)
      return
    }
    this.#root.render(<BMEditor host={this.#host} documentKey={this.#key} ref={this.#api}
      readOnly={this.hasAttribute('readonly')}
      onEvent={(name,detail)=>this.dispatchEvent(new CustomEvent(name,{detail}))}/>)
  }
  load(key){return this.#api.current?.load(key)??Promise.resolve(false)}
  focus(){this.#api.current?.focus()}
  requestSave(){return this.#api.current?.requestSave()??Promise.resolve(false)}
  getSnapshot(){return this.#api.current?.getSnapshot()??null}
  destroy(){this.#root?.unmount();this.#root=null}
}
if(!customElements.get('bm-editor'))customElements.define('bm-editor',BMElement)
