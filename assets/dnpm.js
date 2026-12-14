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
    <label class="field">Mês de referência<select>${Array.from({length:25},(_,m)=>`<option value="${m}">${monthLabel(m)}</option>`).join('')}</select></label>
    <p data-range></p>
    <div data-items></div>
    <div role="status"></div>
    <small><a target="_blank" rel="noopener" href="https://bvsms.saude.gov.br/bvs/publicacoes/caderneta_crianca_menino_passaporte_cidadania_7ed.pdf">Ministério da Saúde · Caderneta, 7ª ed.</a> — marcos e condutas (p. 79–83), correção para 40 semanas (p. 19).<br>
    <a target="_blank" rel="noopener" href="https://www.sbp.com.br/pediatria-para-familias/primeira-infancia/a-crianca-prematura-suas-peculiaridades-e-o-papel-da-familia/">SBP · Prematuridade</a> — idade corrigida nos dois primeiros anos.</small>`
  form.querySelector('[data-growth-notice]').after(section)
  const find = selector => section.querySelector(selector)
  const prem = find('[data-prem]')
  const [weeks,days] = section.querySelectorAll('input[type=number]')
  const picker = find('select')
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
    const band = bandFor(Number(picker.value))
    const [start,...items] = band
    const end = bands[bands.indexOf(band)+1]?.[0] ?? 30
    const future = !bandFor(months) || start > bandFor(months)[0]
    find('[data-range]').textContent = `Faixa de ${start} a menos de ${end} meses · MS` + (future ? ' · Somente consulta' : '')
    find('[data-items]').innerHTML = items.map((item,i) => {
      const key = start+'-'+i
      return `<label>${item}<select data-key="${key}" ${future?'disabled':''}>${[['','Não avaliado'],['P','Presente'],['A','Ausente']].map(([value,text])=>`<option value="${value}" ${answers[key]===value?'selected':''}>${text}</option>`).join('')}</select></label>`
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
    picker.value = months >= 0 ? months : 0
    render()
  }
  section.addEventListener('input', ({target}) => {
    if (target === picker) return render()
    if (!target.dataset.key) return setAge()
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
