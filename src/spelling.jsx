"use client"
import React, {useEffect, useRef, useState} from 'react'
import {AudioLines, Check, RotateCcw, Volume2, X} from 'lucide-react'

const normalize = text => text.trim().toLowerCase().replaceAll('’', "'").replace(/\s+/g, ' ')

function hint(guess, target) {
  let at = 0
  while (at < guess.length && guess[at] === target[at]) at++
  if (at === guess.length) return '开头都对，还差 ' + (target.length - at) + ' 个字母。'
  if (at === target.length) return '前面都对，末尾多了 ' + (guess.length - at) + ' 个字母。'
  return '再看看第 ' + (at + 1) + ' 个字母。'
}

export default function SpellingPractice({item, onClose, onListen, playing}) {
  const modal = useRef(null)
  const field = useRef(null)
  const [entry, setEntry] = useState('')
  const [result, setResult] = useState('typing')
  const target = normalize(item.word)
  const guess = normalize(entry)
  const correct = result === 'correct'
  const wrong = result === 'wrong'
  const revealed = result === 'answer'

  useEffect(() => {
    const panel = modal.current
    panel.showModal()
    field.current.focus()
    return () => panel.close()
  }, [])

  function restart() {
    setEntry('')
    setResult('typing')
    field.current.focus()
    onListen()
  }

  function submit(event) {
    event.preventDefault()
    if (correct) return onClose()
    if (revealed) return restart()
    if (!guess) return
    setResult(guess === target ? 'correct' : 'wrong')
    field.current.focus()
  }

  return <dialog ref={modal} className="spell-sheet" aria-labelledby="spell-title"
    onCancel={e=>{e.preventDefault();onClose()}}
    onClick={e=>{if(e.target===e.currentTarget)onClose()}}>
    <form onSubmit={submit} autoComplete="off">
      <div className="between">
        <h2 id="spell-title">拼写练习</h2>
        <button type="button" aria-label="关闭拼写练习" onClick={onClose}><X size={21}/></button>
      </div>
      <div className="spell-prompt">
        <button type="button" className="speaker" aria-label="重听单词" title="重听单词"
          onClick={()=>{onListen();field.current.focus()}}>
          {playing ? <AudioLines size={22}/> : <Volume2 size={22}/>}
        </button>
        <div><small>{item.pos}</small><div>{item.meaning}</div></div>
      </div>
      <label className="between" htmlFor="spell-entry">
        <span>听音拼写</span>
        <small>{target.includes(' ') ? target.split(' ').length+' 个单词' : target.length+' 个字母'}</small>
      </label>
      <input ref={field} id="spell-entry" type="text" lang="en" placeholder="输入英文" value={entry}
        autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
        readOnly={correct || revealed} enterKeyHint="done"
        aria-describedby="spell-feedback" aria-invalid={wrong}
        onChange={e=>{setEntry(e.target.value);setResult('typing')}}
        onKeyDown={e=>{if(e.key==='Enter' && (e.nativeEvent.isComposing || e.repeat))e.preventDefault()}}/>
      <div role="status" id="spell-feedback" className={'spell-feedback '+result}>
        {correct ? <><Check size={18}/>拼对了！<strong lang="en">{item.word}</strong></> :
          revealed ? <>正确拼写 <strong lang="en">{item.word}</strong></> :
          wrong ? hint(guess,target) : '按回车或点击「核对拼写」'}
      </div>
      <div className="between spell-actions">
        {revealed ? <button type="button" className="link" onClick={onClose}>返回精讲</button> :
          correct ? <button type="button" className="link" onClick={restart}><RotateCcw size={16}/>再拼一次</button> :
          <button type="button" className="link" onClick={()=>setResult('answer')}>看答案</button>}
        <button type="submit" className="green" disabled={!guess&&!revealed}>
          {correct ? '完成' : revealed ? '再拼一次' : '核对拼写'}
        </button>
      </div>
    </form>
  </dialog>
}
