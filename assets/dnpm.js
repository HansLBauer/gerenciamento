// Caderneta da Criança, 7ª edição, pp. 79–83. Each band starts at the indicated completed month.
const bands = [
  [0, 'Braços e pernas fletidos, cabeça lateralizada', 'Observa um rosto', 'Reage ao som', 'Eleva a cabeça'],
  [1, 'Sorri quando estimulado', 'Abre as mãos', 'Emite sons', 'Movimenta os membros'],
  [2, 'Responde ativamente ao contato social', 'Segura objetos', 'Emite sons e ri alto', 'Eleva a cabeça apoiando-se nos antebraços de bruços'],
  [4, 'Busca objetos ativamente', 'Leva objetos à boca', 'Localiza o som', 'Rola'],
  [6, 'Brinca de esconde-achou', 'Transfere objetos entre as mãos', 'Duplica sílabas', 'Senta sem apoio'],
  [9, 'Imita gestos', 'Faz pinça', 'Produz jargão', 'Anda com apoio'],
  [12, 'Mostra o que quer', 'Coloca blocos na caneca', 'Diz uma palavra', 'Anda sem apoio'],
  [15, 'Usa colher ou garfo', 'Constrói torre de dois cubos', 'Fala três palavras', 'Anda para trás'],
  [18, 'Tira uma peça de roupa', 'Constrói torre de três cubos', 'Aponta duas figuras', 'Chuta bola'],
  [24, 'Veste-se com supervisão', 'Constrói torre de seis cubos', 'Forma frases com duas palavras', 'Pula com ambos os pés']
]
const monthLabel = m => m === 1 ? '1 mês' : m + ' meses'
const bandFor = months => bands.filter(([start]) => start <= months).pop()
const day = 86400000

export function ageMonths(birth, date, correction = 0) {
  const start = new Date(Date.parse(birth) + correction * day)
  const end = new Date(date)
  const last = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth()+1, 0))
  const months = (end.getUTCFullYear()-start.getUTCFullYear())*12 + end.getUTCMonth()-start.getUTCMonth()
  return months - Number(end.getUTCDate() < Math.min(start.getUTCDate(), last.getUTCDate()))
}

export function assess(months, answers) {
  const current = bandFor(months)
  const delayed = [], alerts = []
  if (!current) return {delayed, alerts}
  for (const [start,...items] of bands) {
    if (start > current[0]) break
    items.forEach((item,index) => {
      if (answers[start+'-'+index] !== 'A') return
      if (start < current[0] || start === 0) delayed.push(item)
      else alerts.push(item)
    })
  }
  const complete = current.slice(1).every((_,i) => answers[current[0]+'-'+i] === 'P')
  return {delayed, alerts, complete}
}

export function mountDevelopment(form, patient) {
  const {birth,date,productivity} = patient
  const chronological = ageMonths(birth,date)
  if (!birth || !(chronological >= 0 && chronological <= 24)) return
  const saved = productivity?.dnpm
  const answers = {...saved?.answers}
  const section = document.createElement('section')
  section.className = 'dnpm'
  section.innerHTML = `
    <h3>Desenvolvimento neuropsicomotor</h3>
    <p>Idade na consulta · ${monthLabel(chronological)}</p>
    <label class="check-field"><input type="checkbox" data-prem> Nascimento prematuro</label>
    <div data-ig>
      <label>Semanas ao nascer<input type="number" min="20" max="36" step="1"></label>
      <label>Dias adicionais<input type="number" min="0" max="6" step="1" value="0"></label>
    </div>
    <p data-age></p>
    <div role="status"></div>
    <div data-items></div>
    <small><a target="_blank" rel="noopener" href="https://bvsms.saude.gov.br/bvs/publicacoes/caderneta_crianca_menino_passaporte_cidadania_7ed.pdf">Ministério da Saúde · Caderneta, 7ª ed.</a> — marcos e condutas (p. 79–83), correção para 40 semanas (p. 19).<br>
    <a target="_blank" rel="noopener" href="https://www.sbp.com.br/pediatria-para-familias/primeira-infancia/a-crianca-prematura-suas-peculiaridades-e-o-papel-da-familia/">SBP · Prematuridade</a> — idade corrigida nos dois primeiros anos.</small>`
  form.querySelector('[data-growth-notice]').after(section)
  const find = selector => section.querySelector(selector)
  const prem = find('[data-prem]')
  const [weeks,days] = section.querySelectorAll('input[type=number]')
  const notes = form.elements.notes
  let summary = saved?.summary || ''
  let months
  prem.checked = saved?.weeks != null
  weeks.value = saved?.weeks ?? ''
  days.value = saved?.days ?? 0

  function update() {
    const {delayed,alerts,complete} = assess(months,answers)
    const messages = []
    if (delayed.length) messages.push(`<p class="refer"><strong>Provável atraso · avaliação especializada</strong><br>${delayed.join(' · ')}<br>Acionar equipe multiprofissional e/ou serviço especializado em desenvolvimento infantil conforme a rede local.</p>`)
    if (alerts.length) messages.push(`<p class="alert"><strong>Alerta na faixa atual</strong><br>${alerts.join(' · ')}<br>Verificar a faixa anterior e orientar estímulos.${delayed.length ? '' : ' Reavaliar em 30 dias ou antes se houver sinais de alerta.'}</p>`)
    if (complete && !delayed.length) messages.push('<p class="ok">Todos os marcos da faixa atual estão presentes.</p>')
    find('[role=status]').innerHTML = messages.join('')
    for (const panel of section.querySelectorAll('details')) {
      const absent = panel.querySelectorAll('input[value="A"]:checked:not(:disabled)').length
      const flag = panel.querySelector('[data-flag]')
      const referral = panel.dataset.level === 'refer'
      flag.className = absent ? panel.dataset.level : ''
      flag.textContent = absent ? (referral ? 'Avaliação especializada' : 'Alerta') : ''
      panel.querySelector('[data-advice]').textContent = absent
        ? referral ? 'Provável atraso. Acionar a equipe multiprofissional ou a rede especializada em desenvolvimento infantil.'
          : 'Marco da faixa atual. Verifique a faixa anterior e oriente estímulos.' + (delayed.length ? '' : ' Reavalie em 30 dias ou antes se houver sinais de alerta.')
        : ''
    }
    const next = delayed.length ? 'DNPM · marcos em atraso: '+delayed.join(', ') : ''
    if (summary !== next) {
      const lines = notes.value.split('\n')
      const index = lines.lastIndexOf(summary)
      if (summary && index >= 0) lines.splice(index,1)
      notes.value = [lines.join('\n'),next].filter(Boolean).join('\n')
      summary = next
    }
  }

  function render() {
    const current = bandFor(months)
    const choices = [['','Não avaliado'],['P','Presente'],['A','Ausente']]
    find('[data-items]').innerHTML = Array.from({length:25}, (_,month) => {
      const band = bandFor(month)
      const [start,...items] = band
      const last = (bands[bands.indexOf(band)+1]?.[0] ?? 25) - 1
      const range = last === start ? monthLabel(start) : start+' a '+monthLabel(last)
      const future = !current || month > months
      const level = band === current && start > 0 ? 'alert' : 'refer'
      const rows = items.map((item,i) => {
        const key = start+'-'+i
        const options = choices.map(([value,text]) => `
          <label><input type="checkbox" data-key="${key}" value="${value}"
            ${(future ? '' : answers[key] ?? '') === value ? 'checked' : ''} ${future ? 'disabled' : ''}>${text}</label>`).join('')
        return `<div role="group" aria-label="${item}"><span>${item}</span><div class="dnpm-options">${options}</div></div>`
      }).join('')
      return `<details data-level="${level}" data-month="${month}">
        <summary>${monthLabel(month)}${month === months ? ' · Idade atual' : future ? ' · Somente consulta' : ''}<span data-flag></span></summary>
        ${last > start ? `<small>Marcos de ${range} · A avaliação é compartilhada entre os meses desta faixa.</small>` : ''}
        ${rows}<p data-advice class="${level}"></p></details>`
    }).join('')
    update()
  }

  function setAge() {
    find('[data-ig]').hidden = !prem.checked
    weeks.required = days.required = prem.checked
    weeks.disabled = days.disabled = !prem.checked
    const valid = weeks.validity.valid && days.validity.valid
    months = prem.checked ? valid ? ageMonths(birth,date,280-7*Number(weeks.value)-Number(days.value)) : NaN : chronological
    find('[data-age]').textContent = !prem.checked ? '' : !valid ? 'Informe a idade gestacional ao nascer.' : months < 0 ? 'Antes do termo previsto. Avaliação por marcos indisponível.' : 'Idade corrigida · '+monthLabel(months)
    render()
  }
  section.addEventListener('input', ({target}) => {
    if (!target.dataset.key) return setAge()
    // A Caderneta avalia cada marco uma vez por faixa, mesmo quando há vários meses.
    for (const option of section.querySelectorAll(`input[data-key="${target.dataset.key}"]:not(:disabled)`)) {
      option.checked = option.value === target.value
    }
    if (target.value) answers[target.dataset.key] = target.value
    else delete answers[target.dataset.key]
    update()
  })
  setAge()
  form.readDevelopment = () => {
    update()
    if (!prem.checked && !Object.keys(answers).length) return null
    return {answers,summary,...(prem.checked ? {weeks:Number(weeks.value),days:Number(days.value)} : {})}
  }
}
