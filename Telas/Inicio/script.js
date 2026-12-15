// =========================================================
// TELA INICIAL — LinkOn Chatbot
// Mostra os números de contatos, atendimentos e atendentes,
// os gráficos de pizza de atendimentos por canal e por departamento,
// a lista de motivos de fechamento e a evolução dos atendimentos (por data e por hora).
// Tema e menu ficam em ../../Compartilhado/Scripts/layout.js
// =========================================================


// ---------------------------------------------------------
// 1. DADOS DOS ATENDIMENTOS
// Ainda não há nenhum número vinculado, então os valores
// reais são zero. Quando houver um servidor, estes números
// devem vir dele (com fetch), e não ficar escritos aqui.
// ---------------------------------------------------------
const contactStats = {
  total: 0,  // todos os contatos cadastrados na plataforma
  new: 0,    // contatos novos que entraram
  active: 0, // contatos que ainda estão em atendimento
};

const attendanceStats = {
  byClient: 0, // atendimentos iniciados pelo cliente
  byAgent: 0,  // atendimentos iniciados pelo atendente
};

// Os tempos ficam em SEGUNDOS. null quer dizer "sem dados ainda":
// sem nenhum atendimento, não existe média para calcular.
const agentStats = {
  total: 0,                // atendentes cadastrados
  avgResponseTime: null,   // média do tempo de resposta do atendente
  avgFirstResponse: null,  // média do tempo até a primeira resposta
};


// ---------------------------------------------------------
// 2. MOSTRANDO OS NÚMEROS NA TELA
// O total é a soma dos dois tipos, assim nunca fica diferente deles.
// toLocaleString("pt-BR") escreve 1500 como "1.500".
// ---------------------------------------------------------
function renderStats(stats) {
  const total = stats.byClient + stats.byAgent;

  document.getElementById("total-count").textContent  = total.toLocaleString("pt-BR");
  document.getElementById("client-count").textContent = stats.byClient.toLocaleString("pt-BR");
  document.getElementById("agent-count").textContent  = stats.byAgent.toLocaleString("pt-BR");
}

function renderContactStats(stats) {
  document.getElementById("contacts-total-count").textContent  = stats.total.toLocaleString("pt-BR");
  document.getElementById("contacts-new-count").textContent    = stats.new.toLocaleString("pt-BR");
  document.getElementById("contacts-active-count").textContent = stats.active.toLocaleString("pt-BR");
}

// Transforma segundos em texto curto: 45 → "45 s", 150 → "2 min 30 s",
// 3900 → "1 h 5 min". Sem dados (null), mostra "—".
function formatDuration(seconds) {
  if (seconds === null) return "—";

  const total   = Math.round(seconds);
  const hours   = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs    = total % 60;

  if (hours > 0)   return minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`;
  if (minutes > 0) return secs > 0 ? `${minutes} min ${secs} s` : `${minutes} min`;
  return `${secs} s`;
}

function renderAgentStats(stats) {
  document.getElementById("agents-total-count").textContent  = stats.total.toLocaleString("pt-BR");
  document.getElementById("response-time").textContent       = formatDuration(stats.avgResponseTime);
  document.getElementById("first-response-time").textContent = formatDuration(stats.avgFirstResponse);
}

renderContactStats(contactStats);
renderStats(attendanceStats);
renderAgentStats(agentStats);




// =========================================================
// GRÁFICOS DE PIZZA
// Dois quadrados lado a lado: atendimentos por canal e
// atendimentos por departamento. Os dois usam o mesmo código.
// =========================================================


// ---------------------------------------------------------
// Pizza 1 — DADOS
// Ainda não há nenhum número vinculado, então os valores reais
// são zero. Quando houver um servidor, estes números devem vir
// dele (com fetch). As porcentagens são calculadas sozinhas.
// ---------------------------------------------------------

// Canais: cada um tem a sua cor fixa, definida no styles.css
const channels = [
  { name: "WhatsApp",  count: 0, color: "var(--cor-whatsapp)" },
  { name: "Instagram", count: 0, color: "var(--cor-instagram)" },
  { name: "Facebook",  count: 0, color: "var(--cor-facebook)" },
];

// Departamentos: ainda não há nenhum cadastrado, então a lista está vazia.
// Para cada departamento, acrescente uma linha com o nome e a quantidade:
//   { name: "Vendas",  count: 0 },
//   { name: "Suporte", count: 0 },
// As cores são dadas pela ordem da lista (1º = --cor-1, 2º = --cor-2...).
const departments = [];


// ---------------------------------------------------------
// Pizza 2 — CORES DOS DEPARTAMENTOS
// Mais de 8 fatias ficam difíceis de distinguir, então a partir
// do 8º departamento eles são somados em uma fatia "Outros".
// A cor segue a posição na lista, nunca o tamanho da fatia.
// ---------------------------------------------------------
const MAX_SLICES = 8;

function withDepartmentColors(items) {
  let list = items;
  if (items.length > MAX_SLICES) {
    const rest = items.slice(MAX_SLICES - 1);
    list = [
      ...items.slice(0, MAX_SLICES - 1),
      { name: "Outros", count: rest.reduce((sum, item) => sum + item.count, 0) },
    ];
  }
  return list.map((item, index) => ({ ...item, color: `var(--cor-${index + 1})` }));
}


// ---------------------------------------------------------
// Pizza 3 — CÁLCULO DAS PORCENTAGENS
// Arredonda para números inteiros sem deixar a soma virar 99% ou
// 101%: quem perdeu mais no arredondamento ganha o ponto que falta.
// ---------------------------------------------------------
function calculatePercents(items) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  if (total === 0) return items.map(() => 0);

  const exact   = items.map((item) => (item.count / total) * 100);
  const rounded = exact.map(Math.floor);
  let missing   = 100 - rounded.reduce((sum, value) => sum + value, 0);

  // Ordena pelos "restos" (parte depois da vírgula), do maior para o menor
  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);

  for (const { index } of byRemainder) {
    if (missing <= 0) break;
    rounded[index] += 1;
    missing -= 1;
  }
  return rounded;
}


// ---------------------------------------------------------
// Pizza 4 — DESENHO DA PIZZA EM SVG
// Cada fatia é um "path": sai do centro, vai até a borda, faz um
// arco e volta ao centro. O ângulo de cada fatia é proporcional
// à quantidade. Começa no topo (meio-dia) e gira no sentido horário.
// A porcentagem de cada fatia é escrita dentro dela.
// ---------------------------------------------------------
const SVG_NS = "http://www.w3.org/2000/svg";
const CENTER = 100;  // o desenho tem 200 x 200
const RADIUS = 80;   // sobra uma margem para as porcentagens de fatias pequenas

// Fatias menores que isto (em graus) não têm espaço para o texto,
// então a porcentagem fica logo do lado de fora da fatia
const MIN_SWEEP_FOR_INSIDE_LABEL = 30;

// Converte um ângulo (0 = topo) e uma distância do centro em um ponto x,y
function pointAt(angle, distance = RADIUS) {
  const radians = (angle - 90) * (Math.PI / 180);
  return {
    x: CENTER + distance * Math.cos(radians),
    y: CENTER + distance * Math.sin(radians),
  };
}

function slicePath(startAngle, endAngle) {
  const start = pointAt(startAngle);
  const end   = pointAt(endAngle);
  const largeArc = endAngle - startAngle > 180 ? 1 : 0; // arco maior que meia volta?
  return `M ${CENTER} ${CENTER} L ${start.x} ${start.y} ` +
         `A ${RADIUS} ${RADIUS} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}

function createSvg(tag, attributes) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) {
    element.setAttribute(name, value);
  }
  return element;
}

// Diz se uma cor é escura, para escrever em branco sobre ela.
// getComputedStyle devolve a cor como "rgb(37, 125, 224)".
// A conta compara o contraste do texto preto e do branco sobre a cor.
function isDarkColor(rgbText) {
  const [r, g, b] = rgbText.match(/\d+/g).map((value) => {
    const channel = Number(value) / 255;
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const contrastWithBlack = (luminance + 0.05) / 0.05;
  const contrastWithWhite = 1.05 / (luminance + 0.05);
  return contrastWithWhite > contrastWithBlack;
}

// Escreve a porcentagem no meio da fatia (ou do lado de fora, se a fatia for pequena)
function createPercentLabel(percent, startAngle, sweep, sliceIsDark) {
  const isInside = sweep >= MIN_SWEEP_FOR_INSIDE_LABEL;
  const middle   = startAngle + sweep / 2;
  // Uma fatia de 100% ocupa a pizza toda: o texto vai para o centro
  const position = sweep >= 360
    ? { x: CENTER, y: CENTER }
    : pointAt(middle, isInside ? RADIUS * 0.62 : RADIUS + 12);

  let className = "pie-label";
  if (!isInside) className += " pie-label-outside";   // fora da fatia: cor do texto da página
  else if (sliceIsDark) className += " pie-label-light"; // fatia escura: texto branco

  const label = createSvg("text", {
    class: className,
    x: position.x,
    y: position.y,
  });
  label.textContent = `${percent}%`;
  return label;
}

function renderPie(svg, items) {
  const total    = items.reduce((sum, item) => sum + item.count, 0);
  const percents = calculatePercents(items);

  // Apaga o desenho anterior, mantendo só a descrição (<desc>)
  svg.querySelectorAll(":scope > :not(desc)").forEach((el) => el.remove());

  // Sem atendimentos: não dá para dividir uma pizza vazia,
  // então mostra um anel cinza com o aviso no meio
  if (total === 0) {
    svg.append(createSvg("circle", { class: "pie-empty-ring", cx: CENTER, cy: CENTER, r: RADIUS - 8 }));
    // O aviso vai em duas linhas para caber dentro do anel
    ["Sem atendimentos", "ainda"].forEach((line, index) => {
      const text = createSvg("text", { class: "pie-empty-text", x: CENTER, y: CENTER - 3 + index * 15 });
      text.textContent = line;
      svg.append(text);
    });
    return total;
  }

  const labels = []; // os textos são desenhados por último, para ficarem por cima das fatias
  let angle = 0;

  items.forEach((item, index) => {
    if (item.count === 0) return; // fatia de 0% não é desenhada

    const sweep = (item.count / total) * 360;
    // Uma fatia com 100% é o círculo inteiro (um arco de 360° não funciona no SVG)
    const shape = sweep >= 360
      ? createSvg("circle", { cx: CENTER, cy: CENTER, r: RADIUS })
      : createSvg("path", { d: slicePath(angle, angle + sweep) });

    shape.setAttribute("class", "slice");
    shape.style.fill = item.color;
    // O nome aparece na caixinha ao passar o mouse
    shape.dataset.label = `${item.name}: ${percents[index]}%`;
    shape.dataset.detail = `${item.count.toLocaleString("pt-BR")} atendimentos`;
    svg.append(shape);

    // A cor real da fatia (já com o tema aplicado) decide a cor do texto
    const sliceIsDark = isDarkColor(getComputedStyle(shape).fill);
    labels.push(createPercentLabel(percents[index], angle, sweep, sliceIsDark));
    angle += sweep;
  });

  labels.forEach((label) => svg.append(label));
  return total;
}


// ---------------------------------------------------------
// Pizza 5 — CAIXINHA AO PASSAR O MOUSE NUMA FATIA
// Cada pizza tem a sua caixinha (tooltip) logo ao lado no HTML.
// ---------------------------------------------------------
function setupTooltip(svg, tooltip) {
  function clearHover() {
    svg.querySelectorAll(".slice.hover").forEach((el) => el.classList.remove("hover"));
  }

  svg.addEventListener("mousemove", (event) => {
    const slice = event.target.closest(".slice");
    clearHover();

    if (!slice) {
      tooltip.hidden = true;
      svg.classList.remove("hovering");
      return;
    }

    slice.classList.add("hover");
    svg.classList.add("hovering");

    // Posição do mouse dentro da área da pizza
    const box = svg.getBoundingClientRect();
    tooltip.style.left = `${event.clientX - box.left}px`;
    tooltip.style.top  = `${event.clientY - box.top}px`;
    tooltip.innerHTML  = `<strong>${slice.dataset.label}</strong><br>${slice.dataset.detail}`;
    tooltip.hidden = false;
  });

  svg.addEventListener("mouseleave", () => {
    tooltip.hidden = true;
    svg.classList.remove("hovering");
    clearHover();
  });
}


// ---------------------------------------------------------
// Pizza 6 — MONTANDO OS DOIS GRÁFICOS
// "name" é o final dos ids no HTML: pie-<name>, tooltip-<name>, total-<name>
// ---------------------------------------------------------
function mountPieChart(name, items) {
  const svg   = document.getElementById(`pie-${name}`);
  const total = renderPie(svg, items);
  document.getElementById(`total-${name}`).textContent = total.toLocaleString("pt-BR");
  setupTooltip(svg, document.getElementById(`tooltip-${name}`));

  // Ao trocar entre modo claro e escuro as cores das fatias mudam,
  // então a pizza é redesenhada para reescolher a cor das porcentagens
  new MutationObserver(() => renderPie(svg, items))
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

mountPieChart("channels", channels);
mountPieChart("departments", withDepartmentColors(departments));


// =========================================================
// MOTIVOS DE FECHAMENTO
// Lista com cada motivo usado para fechar um atendimento e
// quantas vezes ele foi usado, do mais usado para o menos usado.
// =========================================================

// Ainda não há nenhum motivo cadastrado, então a lista está vazia.
// Para cada motivo, acrescente uma linha com o nome e a quantidade:
//   { name: "Problema resolvido", count: 0 },
//   { name: "Cliente não respondeu", count: 0 },
// Os motivos poderão vir da futura tela de Configurações.
const closeReasons = [];

function renderCloseReasons(reasons) {
  const list  = document.getElementById("reasons-list");
  const total = reasons.reduce((sum, reason) => sum + reason.count, 0);
  document.getElementById("total-reasons").textContent = total.toLocaleString("pt-BR");
  list.innerHTML = "";

  // Sem motivos cadastrados: mostra um aviso no lugar da lista
  if (reasons.length === 0) {
    const empty = document.createElement("li");
    empty.className = "reasons-empty";
    empty.textContent = "Nenhum motivo cadastrado ainda";
    list.append(empty);
    return;
  }

  // [...reasons] faz uma cópia, para ordenar sem mexer na lista original
  const sorted = [...reasons].sort((a, b) => b.count - a.count);

  sorted.forEach((reason) => {
    const row   = document.createElement("li");
    const name  = document.createElement("span");
    const count = document.createElement("strong");

    row.className   = "reason";
    name.className  = "reason-name";
    count.className = "reason-count";
    name.textContent  = reason.name;
    name.title        = reason.name; // nome completo ao passar o mouse, se for cortado
    count.textContent = reason.count.toLocaleString("pt-BR");

    row.append(name, count);
    list.append(row);
  });
}

renderCloseReasons(closeReasons);


// =========================================================
// EVOLUÇÃO DOS ATENDIMENTOS
// Dois gráficos de barras:
//   - por data: um dia por barra, no período escolhido (De / Até),
//     com três cartões de resumo do período;
//   - por hora: uma hora por barra (0h às 23h) do dia escolhido.
// Os dois usam o mesmo código de desenho (createBarChart).
// =========================================================


// ---------------------------------------------------------
// Evolução 1 — DATAS
// As datas ficam no formato "AAAA-MM-DD" (o mesmo do campo de data),
// sempre usando o horário do computador.
// ---------------------------------------------------------

// Objeto Date → "2026-12-02"
function toIsoDate(date) {
  const year  = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day   = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// "2026-12-02" → objeto Date (meia-noite, no horário do computador)
function fromIsoDate(isoDate) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Soma (ou subtrai) dias: addDays("2026-12-02", -6) → "2026-11-26"
function addDays(isoDate, days) {
  const date = fromIsoDate(isoDate);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

// Lista com todos os dias de "start" até "end", incluindo os dois
function daysBetween(start, end) {
  const days = [];
  for (let day = start; day <= end; day = addDays(day, 1)) days.push(day);
  return days;
}

// "2026-12-02" → "02/12/2026"
function toBrazilianDate(isoDate) {
  const [year, month, day] = isoDate.split("-");
  return `${day}/${month}/${year}`;
}

// "2026-12-02" → "02/12" (para as datas embaixo das barras)
function toShortDate(isoDate) {
  const [, month, day] = isoDate.split("-");
  return `${day}/${month}`;
}

// "2026-12-02" → "qua., 02/12/2026" (para a caixinha do mouse)
function toLongDate(isoDate) {
  const weekday = fromIsoDate(isoDate).toLocaleDateString("pt-BR", { weekday: "short" });
  return `${weekday}, ${toBrazilianDate(isoDate)}`;
}

// 14 → "14h às 15h"; a última hora fica "23h à 0h"
function hourRange(hour) {
  const next = (hour + 1) % 24;
  return next === 0 ? `${hour}h à 0h` : `${hour}h às ${next}h`;
}

const today = toIsoDate(new Date());

function isIsoDate(text) {
  return /^\d{4}-\d{2}-\d{2}$/.test(text || "");
}

// Guarda um valor no endereço da página (?de=...&ate=...&dia=...),
// assim as escolhas continuam iguais quando a página recarrega sozinha
function saveInUrl(values) {
  const url = new URL(location.href);
  for (const [name, value] of Object.entries(values)) url.searchParams.set(name, value);
  history.replaceState(null, "", url);
}

const urlParams = new URLSearchParams(location.search);


// ---------------------------------------------------------
// Evolução 2 — DADOS
// Ainda não há nenhum número vinculado, então os valores reais
// são zero. Quando houver um servidor, os números devem vir dele
// (com fetch), e não ficar escritos aqui.
// ---------------------------------------------------------

// Um item por dia do período: { date, count }
function getDailyAttendances(start, end) {
  return daysBetween(start, end).map((date) => ({ date, count: 0 }));
}

// 24 números, um por hora do dia: a posição 0 é das 0h às 1h,
// a posição 1 é das 1h às 2h, e assim até a posição 23 (23h à 0h)
function getHourlyAttendances(day) {
  return new Array(24).fill(0);
}


// ---------------------------------------------------------
// Evolução 3 — ESCALA DOS GRÁFICOS
// Escolhe o valor do topo do gráfico e o passo entre as linhas
// de grade, sempre com números "redondos" (1, 2, 5, 10, 20, 50...)
// e inteiros, já que não existe meio atendimento.
// Sem atendimentos, a escala vai de 0 a 4 só para desenhar a grade.
// ---------------------------------------------------------
const GRID_STEPS = 4; // quantas faixas de grade, mais ou menos

function niceScale(max) {
  if (max === 0) return { top: GRID_STEPS, step: 1 };

  const rough     = max / GRID_STEPS;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10]
    .map((factor) => Math.max(1, factor * magnitude))
    .find((candidate) => candidate >= rough);

  return { top: Math.ceil(max / step) * step, step };
}


// ---------------------------------------------------------
// Evolução 4 — GRÁFICO DE BARRAS (usado pelos dois gráficos)
// "prefix" é o começo dos ids no HTML: <prefix>-plot, <prefix>-bars...
// Cada item a desenhar é { label, title, count }:
//   label → texto embaixo da barra ("02/12" ou "14h")
//   title → texto em negrito na caixinha do mouse
// Cada barra fica dentro de uma "coluna" que ocupa toda a altura,
// assim é fácil passar o mouse mesmo numa barra baixinha.
// Cada barra com atendimentos mostra a quantidade em cima dela.
// Com muitas barras, só alguns textos aparecem embaixo, para não
// ficarem uns em cima dos outros (no celular, menos ainda).
// ---------------------------------------------------------
function createBarChart(prefix, { maxLabels, maxLabelsMobile }) {
  const find      = (name) => document.getElementById(`${prefix}-${name}`);
  const plot      = find("plot");
  const yAxis     = find("y-axis");
  const gridlines = find("gridlines");
  const bars      = find("bars");
  const xAxis     = find("x-axis");
  const emptyNote = find("empty");
  const tooltip   = find("tooltip");
  let items = [];

  function render(newItems) {
    items = newItems;
    hideTooltip();

    const max = Math.max(...items.map((item) => item.count));
    const { top, step } = niceScale(max);

    // Linhas de grade e números da esquerda (de baixo para cima)
    yAxis.innerHTML = "";
    gridlines.innerHTML = "";
    for (let value = 0; value <= top; value += step) {
      const position = `${(value / top) * 100}%`;

      const label = document.createElement("span");
      label.style.bottom = position;
      label.textContent = value.toLocaleString("pt-BR");
      yAxis.append(label);

      const line = document.createElement("div");
      line.className = value === 0 ? "gridline baseline" : "gridline";
      line.style.bottom = position;
      gridlines.append(line);
    }

    // Uma coluna por item, nas barras e nos textos de baixo
    const columns = `repeat(${items.length}, 1fr)`;
    bars.style.gridTemplateColumns  = columns;
    xAxis.style.gridTemplateColumns = columns;

    // De quantos em quantos itens aparece um texto embaixo
    const labelEvery       = Math.ceil(items.length / maxLabels);
    const labelEveryMobile = Math.ceil(items.length / maxLabelsMobile);

    bars.innerHTML = "";
    xAxis.innerHTML = "";
    items.forEach(({ label, title, count }, index) => {
      const slot = document.createElement("div");
      slot.className = "bar-slot";
      slot.tabIndex = 0; // dá para navegar pelas barras com a tecla Tab
      slot.setAttribute("role", "listitem");
      slot.dataset.index = index;
      slot.setAttribute("aria-label", `${title}: ${count} atendimentos`);

      const bar = document.createElement("div");
      bar.className = "bar";
      bar.style.height = `${(count / top) * 100}%`;
      if (count === 0) bar.classList.add("bar-zero"); // barra vazia não aparece

      // Quantidade em cima da barra (barra com zero não mostra nada)
      if (count > 0) {
        const value = document.createElement("span");
        value.className = "bar-value";
        value.textContent = count.toLocaleString("pt-BR");
        bar.append(value);
      }

      slot.append(bar);
      bars.append(slot);

      const text = document.createElement("span");
      text.textContent = label;
      if (index % labelEvery !== 0)       text.classList.add("minor");
      if (index % labelEveryMobile !== 0) text.classList.add("minor-mobile");
      xAxis.append(text);
    });

    emptyNote.hidden = max > 0;
  }

  // --- Caixinha ao passar o mouse (ou o Tab) numa barra ---
  function showTooltip(slot) {
    const { title, count } = items[Number(slot.dataset.index)];

    bars.querySelectorAll(".bar-slot.hover").forEach((el) => el.classList.remove("hover"));
    slot.classList.add("hover");
    bars.classList.add("hovering");

    tooltip.innerHTML =
      `<strong>${title}</strong><br>` +
      `${count.toLocaleString("pt-BR")} ${count === 1 ? "atendimento" : "atendimentos"}`;

    // Centro da coluna e topo da barra, medidos dentro da área do gráfico
    const plotBox = plot.getBoundingClientRect();
    const slotBox = slot.getBoundingClientRect();
    const barBox  = slot.firstElementChild.getBoundingClientRect();
    const center  = slotBox.left - plotBox.left + slotBox.width / 2;
    tooltip.style.left = `${center}px`;
    tooltip.style.top  = `${barBox.top - plotBox.top}px`;
    tooltip.hidden = false;

    // Perto das bordas, a caixinha encosta para dentro em vez de sair do gráfico
    tooltip.classList.toggle("align-left",  center < 70);
    tooltip.classList.toggle("align-right", center > plotBox.width - 70);
  }

  function hideTooltip() {
    tooltip.hidden = true;
    bars.classList.remove("hovering");
    bars.querySelectorAll(".bar-slot.hover").forEach((el) => el.classList.remove("hover"));
  }

  bars.addEventListener("mouseover", (event) => {
    const slot = event.target.closest(".bar-slot");
    if (slot) showTooltip(slot);
  });
  bars.addEventListener("mouseleave", hideTooltip);
  bars.addEventListener("focusin", (event) => showTooltip(event.target));
  bars.addEventListener("focusout", hideTooltip);

  return { render };
}


// ---------------------------------------------------------
// Evolução 5 — GRÁFICO POR DATA: ESCOLHA DO PERÍODO (De / Até)
// Começa com os últimos 7 dias (contando hoje) e tem no máximo
// 31 dias, para as barras caberem bem.
// ---------------------------------------------------------
const DEFAULT_DAYS = 7;
const MAX_DAYS     = 31;

const startInput = document.getElementById("start-date");
const endInput   = document.getElementById("end-date");

// Arruma um período: nada depois de hoje, início antes do fim
// e no máximo MAX_DAYS dias (se passar, o início é puxado para perto do fim)
function fixPeriod(start, end) {
  if (!isIsoDate(end) || end > today) end = today;
  if (!isIsoDate(start)) start = addDays(end, -(DEFAULT_DAYS - 1));
  if (start > end) start = end;
  const earliest = addDays(end, -(MAX_DAYS - 1));
  if (start < earliest) start = earliest;
  return { start, end };
}

function applyPeriod(start, end) {
  const period = fixPeriod(start, end);
  startInput.value = period.start;
  endInput.value   = period.end;
  startInput.max   = period.end; // o início não pode passar do fim
  endInput.min     = period.start;
  endInput.max     = today;      // não deixa escolher um dia que ainda não chegou
  return period;
}

function onPeriodChange() {
  const { start, end } = applyPeriod(startInput.value, endInput.value);
  saveInUrl({ de: start, ate: end });
  renderDaily(start, end);
}

startInput.addEventListener("change", onPeriodChange);
endInput.addEventListener("change", onPeriodChange);


// ---------------------------------------------------------
// Evolução 6 — GRÁFICO POR DATA: RESUMO E DESENHO
// ---------------------------------------------------------
const dailyChart = createBarChart("daily", { maxLabels: 12, maxLabelsMobile: 6 });

function renderDailySummary(days) {
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const max   = Math.max(...days.map((day) => day.count));

  document.getElementById("period-total").textContent = total.toLocaleString("pt-BR");

  // Dia com mais atendimentos. Sem atendimentos, não há pico.
  // Se dois dias empatarem, vale o primeiro.
  const peak = days.find((day) => day.count === max);
  document.getElementById("peak-day").textContent =
    max > 0 ? toBrazilianDate(peak.date) : "—";

  // Média com no máximo uma casa decimal: 2,5
  document.getElementById("day-average").textContent =
    (total / days.length).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

function renderDaily(start, end) {
  const days = getDailyAttendances(start, end);
  renderDailySummary(days);

  document.getElementById("daily-title").textContent = start === end
    ? `Atendimentos por dia · ${toBrazilianDate(start)}`
    : `Atendimentos por dia · ${toBrazilianDate(start)} a ${toBrazilianDate(end)}`;

  dailyChart.render(days.map(({ date, count }) => ({
    label: toShortDate(date),
    title: toLongDate(date),
    count,
  })));
}

const initialPeriod = applyPeriod(urlParams.get("de"), urlParams.get("ate"));
renderDaily(initialPeriod.start, initialPeriod.end);


// ---------------------------------------------------------
// Evolução 7 — GRÁFICO POR HORA
// Mostra o dia escolhido inteiro, da meia-noite (0h) até a
// meia-noite seguinte: 24 barras. Começa no dia de hoje.
// No celular, só as horas de 3 em 3 aparecem embaixo.
// ---------------------------------------------------------
const hourlyChart = createBarChart("hourly", { maxLabels: 24, maxLabelsMobile: 8 });
const dayInput    = document.getElementById("hourly-day");

function renderHourly(day) {
  document.getElementById("hourly-title").textContent =
    `Atendimentos por hora · ${toBrazilianDate(day)}`;

  hourlyChart.render(getHourlyAttendances(day).map((count, hour) => ({
    label: `${hour}h`,
    title: `${toBrazilianDate(day)}, ${hourRange(hour)}`,
    count,
  })));
}

const dayFromUrl = urlParams.get("dia");
dayInput.max   = today; // não deixa escolher um dia que ainda não chegou
dayInput.value = isIsoDate(dayFromUrl) && dayFromUrl <= today ? dayFromUrl : today;

dayInput.addEventListener("change", () => {
  if (!dayInput.value || dayInput.value > today) dayInput.value = today;
  saveInUrl({ dia: dayInput.value });
  renderHourly(dayInput.value);
});

renderHourly(dayInput.value);
