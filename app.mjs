import { topics, parseValue, evaluate } from './formulas.mjs';
import { vectorGraph, distanceGraph } from './graphs.mjs';

const $ = id => document.getElementById(id);
const iconOrder = ['arc','line','trend','down','orbit','force','balance','bolt',
 'gauge','impulse','impact','vector','electric','box','temp','power','grid'];
let topic = topics[0], formula = topic.formulas[0], fields = [];
let activeTopic = null;
const cards = new Map(topics.map(item => {
 const card = document.createElement('a');
 card.className = 'topic-card';
 card.href = '#' + item.id;
 card.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState({fromCatalog:true},'',card.href);
  renderRoute(true);
 });
 const icon = document.createElement('span'), illustration = document.createElement('span');
 icon.className = 'topic-icon';
 icon.setAttribute('aria-hidden','true');
 illustration.className = 'topic-illustration';
 const position = iconOrder.indexOf(item.glyph);
 illustration.style.backgroundPosition = `${(position % 4) * 100/3}% ${Math.floor(position/4) * 25}%`;
 icon.append(illustration);
 const copy = document.createElement('span'), title = document.createElement('strong'), description = document.createElement('span');
 copy.className = 'topic-copy';
 title.textContent = item.name;
 description.className = 'topic-description';
 description.textContent = item.description;
 copy.append(title,description);
 card.append(icon,copy);
 $('topics').append(card);
 return [item.id,card];
}));
$('formula').addEventListener('change', e => selectFormula(Number(e.target.value)));

function renderRoute(moveFocus = false) {
 const item = topics.find(t => '#' + t.id === location.hash);
 const previous = activeTopic;
 activeTopic = item?.id ?? null;
 $('home').hidden = !!item;
 $('workspace').hidden = !item;
 if (item) {
  topic = item;
  $('topic-title').textContent = item.name;
  $('topic-description').textContent = item.description;
  renderFormulaOptions(item.formulas);
  selectFormula(0);
  document.title = `${item.name} · ScienceMath`;
 } else {
  document.title = 'ScienceMath · Calculadora de física';
 }
 if (moveFocus) {
  const target = item ? $('topic-title') : cards.get(previous) ?? $('home-title');
  if (item || !previous) window.scrollTo(0,0);
  target.focus();
 }
}
function renderFormulaOptions(formulas) {
 const select = $('formula');
 select.replaceChildren();
 const sections = new Map();
 formulas.forEach((formula,index) => {
  let container = select;
  if (formula.section) {
   if (!sections.has(formula.section)) {
    const group = document.createElement('optgroup');
    group.label = formula.section;
    select.append(group);
    sections.set(formula.section,group);
   }
   container = sections.get(formula.section);
  }
  container.append(new Option(formula.name,index));
 });
}
$('back').addEventListener('click', event => {
 if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
 event.preventDefault();
 if (history.state?.fromCatalog) { history.back(); return; }
 history.replaceState(null,'',location.pathname + location.search);
 renderRoute(true);
});
window.addEventListener('hashchange',()=>{
 const route = topics.find(t => '#' + t.id === location.hash)?.id ?? null;
 if (route !== activeTopic) renderRoute(true);
});
function selectFormula(index) {
 formula = topic.formulas[index];
 $('equation').textContent = formula.equation;
 $('note').textContent = formula.note;
 resetFields();
}
function resetFields() {
 fields = [];
 $('fields').replaceChildren();
 formula.fields.forEach(addField);
 $('actions').hidden = !formula.compute;
 $('segments').hidden = !formula.repeat;
 $('remove').disabled = true;
 $('add').disabled = false;
 resetResult();
}
function addField(field) {
 const row = document.createElement('div'), box = document.createElement('div'), input = document.createElement('input'), label = document.createElement('label');
 const id = `value-${fields.length+1}`;
 row.className = 'field';
 box.className = 'input-box';
 label.htmlFor = id;
 label.textContent = field.label + ' ';
 if (field.symbol && field.symbol !== field.unit) {
  const symbol = document.createElement('span');
  symbol.className = 'symbol';
  symbol.textContent = `(${field.symbol})`;
  label.append(symbol);
 }
 input.id = id;
 input.type = 'text';
 input.inputMode = field.scientific || field.signed ? 'text' : field.integer ? 'numeric' : 'decimal';
 input.autocomplete = 'off';
 input.spellcheck = false;
 input.placeholder = field.scientific ? '0 o 2e-6' : '0';
 input.required = true;
 input.value = field.value ?? '';
 box.append(input);
 if (field.unit) {
  const unit = document.createElement('span');
  unit.textContent = field.unit;
  unit.id = id + '-unit';
  input.setAttribute('aria-describedby',unit.id);
  box.style.setProperty('--unit-padding',`max(55px, ${field.unit.length + 3}ch)`);
  box.classList.add('with-unit');
  box.append(unit);
 }
 row.append(label,box);
 $('fields').append(row);
 fields.push({field,input,row});
 input.addEventListener('input', resetResult);
 return input;
}
function resetResult() {
 $('result').textContent = '—';
 $('unit').textContent = formula.unit;
 $('result-hint').textContent = formula.compute ? 'Ingresa los datos y pulsa Calcular.'
  : formula.reference ? 'Constante de referencia.' : 'Unidad del Sistema Internacional.';
 if (!formula.compute) $('result').textContent = formula.unit;
 if (!formula.compute) $('unit').textContent = '';
 $('error').hidden = true;
 $('graph').hidden = true;
 $('graph-content').replaceChildren();
 fields.forEach(({input,field})=>{
  input.removeAttribute('aria-invalid');
  if(field.unit) input.setAttribute('aria-describedby',input.id+'-unit');
  else input.removeAttribute('aria-describedby');
 });
}
$('clear').addEventListener('click',()=>{
 fields.forEach(({field,input})=>{input.value=field.value??'';});
 resetResult();
 fields[0]?.input.focus();
});
$('add').addEventListener('click',()=>{
 const index = fields.length + 1;
 if(index > 30) return;
 resetResult();
 $('remove').disabled = false;
 $('add').disabled = index === 30;
 addField({...formula.fields[0],label:`Distancia del tramo ${index}`,symbol:`d${index}`}).focus();
});
$('remove').addEventListener('click',()=>{
 if(fields.length <= 1) return;
 fields.pop().row.remove();
 $('remove').disabled = fields.length === 1;
 $('add').disabled = false;
 resetResult();
 if ($('remove').disabled) $('add').focus();
});
const fmt = new Intl.NumberFormat('es-MX',{maximumSignificantDigits:10,useGrouping:false});
function showScientific(coefficient, exponent){
 if (!coefficient) return '0';
 const rounded = Number(coefficient.toPrecision(10));
 return Math.abs(rounded) === 10
  ? `${rounded / 10} × 10^${exponent + 1}`
  : `${fmt.format(rounded)} × 10^${exponent}`;
}
function showNumber(n){
 if(n !== 0 && (Math.abs(n)<1e-6 || Math.abs(n)>=1e10)){
  const [coefficient, exponent] = n.toExponential(8).split('e').map(Number);
  return `${fmt.format(coefficient)} × 10^${exponent}`;
 }
 return fmt.format(n || 0);
}
$('calculator').addEventListener('submit', e=>{
 e.preventDefault();
 if(!formula.compute) return;
 resetResult();
 let bad;
 try {
  const values = fields.map(({field,input})=>{
   try { return parseValue(input.value,field); }
   catch (error) { bad = input; throw Error(`${field.label}: ${error.message}`); }
  });
  const value = evaluate(formula,values);
  $('result').textContent = Array.isArray(value) ? showScientific(...value)
   : typeof value === 'number' ? showNumber(value) : value;
  $('result-hint').textContent = formula.name;
  if (formula.chart) {
   const isVector = formula.chart === 'vector';
   $('graph-title').textContent = isVector ? 'Plano cartesiano' : 'Distancia acumulada';
   $('graph-content').innerHTML = isVector
    ? vectorGraph(formula.components ? formula.components(values) : values,showNumber)
    : distanceGraph(values,showNumber);
   $('graph').hidden = false;
  }
  const output = $(formula.chart ? 'graph' : 'result');
  const bounds = output.getBoundingClientRect();
  if(bounds.bottom > window.innerHeight || bounds.top < 0) {
   $(formula.chart ? 'graph' : 'result-title').scrollIntoView({block:formula.chart ? 'start' : 'center'});
  }
 } catch(error) {
  $('error').textContent = error.message;
  $('error').hidden = false;
  if(bad){
   bad.setAttribute('aria-invalid','true');
   bad.setAttribute('aria-describedby', [bad.getAttribute('aria-describedby'), 'error'].filter(Boolean).join(' '));
   bad.focus();
  }
 }
});
renderRoute();

let deferredInstall;
const install = $('install');
const standalone = matchMedia('(display-mode: standalone)');
function checkInstalled(){ install.hidden = standalone.matches || navigator.standalone === true; }
checkInstalled();
standalone.addEventListener('change',checkInstalled);
window.addEventListener('beforeinstallprompt', e=>{e.preventDefault();deferredInstall=e;});
window.addEventListener('appinstalled',()=>{deferredInstall=null;install.hidden=true;});
install.addEventListener('click',async ()=>{
 if(!deferredInstall){$('install-help').showModal();return;}
 const prompt = deferredInstall;
 deferredInstall = null;
 try { await prompt.prompt(); } catch { $('install-help').showModal(); }
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
