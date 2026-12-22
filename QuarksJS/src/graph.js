let map = new graph();

function hideGraph(){
    const gw = getUIElement('graphWrapper');
    gw.classList.add('hide');
}

function showGraph(itemID){
    console.log('SHOWGRAPH', itemID);
    const gw = getUIElement('graphWrapper');
    gw.classList.remove('hide');

    map = new graph(itemID);
    map.generateGraph();
}

function updateGraph(){
    map.init();
    map.generateGraph();
}

function graph(itemID){
    if(!itemID){return;}

    this.svg = getUIElement('graph');
    this.up = Number(getUIElement('graphUp').value);
    this.down = Number(getUIElement('graphDown').value);
    this.rows = this.up + this.down + 1;

    this.item = game.inventory.children[itemID];
    this.init();
}

graph.prototype.init = function(){
    this.svg.innerHTML = '';
    this.sources = {};

    this.up = Number(getUIElement('graphUp').value);
    this.down = Number(getUIElement('graphDown').value);
    this.rows = this.up + this.down + 1;

    for(let i=0;i<this.rows;i++){this.sources[i]=[];}

    //name, children, parents
    this.sources[this.up].push(this.item.f.id);
    this.getUp(this.item, this.up-1);
    this.getDown(this.item, 0);

    for(let i=0;i<=this.rows;i++){
        if(this.sources[i]?.length === 0){
            delete this.sources[i];
            this.rows--;
            if(i<this.up){this.up--;}
            else{this.down--;}
        }
    }

    const maxItems = Math.max(...Object.values(this.sources).map(row => row.length));
    this.canvasW = Math.max(1000, maxItems * 250);

    this.svg.setAttribute('width', this.canvasW);
    this.svg.setAttribute('viewBox', `0 0 ${this.canvasW} 1000`);

    this.rowH = 1000 / (this.rows*2);
}

graph.prototype.generateGraph = function(){
    const svg = getUIElement('graph');
    this.drawItemRows();
}

graph.prototype.drawItemRows = function(){
    let c = 0;
    const keys = Object.keys(this.sources).sort();
    keys.forEach(k => this.drawItemRow(c++, k));
}

graph.prototype.drawItemRow = function(row, key){
    const len = this.sources[key].length;
    const step = this.canvasW / (len * 1.2);
    const w = step * .8;
    const y = (row * 2) * this.rowH + this.rowH/2

    for(let i=0; i<len;i++){
        const x = i*step + w*.1;

        console.log(game.inventory.children[this.sources[key][i]].f.id, this.item.id, this.item);
        const text = game.inventory.children[this.sources[key][i]].f.n;
        const c = game.inventory.children[this.sources[key][i]].f.id !== this.item.f.id ? '#0065FF' : '#FFFFFF';
        const r = this.createRect(x, y, w, this.rowH, c);
        const t = this.createText(x+(w / 2), y + (this.rowH/2), text, c);

        r.id = `graph_rect_${game.inventory.children[this.sources[key][i]].f.id}`;
        r.style.cursor = 'pointer';
        addUIEventListener(r, () => showGraph(game.inventory.children[this.sources[key][i]].f.id));
        t.id = `graph_text_${game.inventory.children[this.sources[key][i]].f.id}`;
        t.style.cursor = 'pointer';
        addUIEventListener(t, () => showGraph(game.inventory.children[this.sources[key][i]].f.id));

    };
}


graph.prototype.createRect = function(x,y,w,h,c){
    const i = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    i.setAttribute("x",x);
    i.setAttribute("y",y);
    i.setAttribute("rx",10);
    i.setAttribute("ry",10);
    i.setAttribute("width",w);
    i.setAttribute("height",h);
    i.setAttribute("stroke",c);
    this.svg.appendChild(i);
    return i;
}

graph.prototype.createText = function(x,y,text,c){
    const svg = getUIElement('graph');
    const i = document.createElementNS("http://www.w3.org/2000/svg", "text");
    i.setAttribute('x', x);
    i.setAttribute('y', y);
    i.setAttribute('text-anchor', 'middle');
    i.setAttribute("fill", c);
    i.textContent = text;
    svg.appendChild(i);

    return i;
}

graph.prototype.getUp = function(item, c){
    if(c < 0){return;}
    //for each input add to this.sources[c]
    item.g.forEach(g => {
        g.i.forEach(i => {
            if(!this.sources[c].includes(i.inv.f.id)){
                this.sources[c].push(i.inv.f.id);
                this.getUp(i.inv, c-1);
            }
        });
    });
}
graph.prototype.getDown = function(item, c){
    if(c >= this.down){return;}

    //get all the outputs this can make n levels.

}


function drawEdges(edges) {
    const container = getUIElement('graphArea');
    const svg = getUIElement('graph');
    const base = container.getBoundingClientRect();
    svg.setAttribute("width", container.scrollWidth);
    svg.setAttribute("height", container.scrollHeight);
    svg.innerHTML = ""; // clear previous draw

    for (const { fromEl, toEl, dashed, color = "#64748b" } of edges) {
        if (!fromEl || !toEl) continue;

        const a = fromEl.getBoundingClientRect();
        const b = toEl.getBoundingClientRect();

        // Right-center of source -> Left-center of target (relative to scroll container)
        const x1 = a.right - base.left + container.scrollLeft;
        const y1 = a.top + a.height / 2 - base.top + container.scrollTop;
        const x2 = b.left - base.left + container.scrollLeft;
        const y2 = b.top + b.height / 2 - base.top + container.scrollTop;

        // Cubic Bezier control points (smooth horizontal S-curve)
        const dx = Math.max(24, Math.abs(x2 - x1) * 0.5);
        const d = `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`;

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", d);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", color);
        path.setAttribute("stroke-width", "1.75");
        if (dashed) path.setAttribute("stroke-dasharray", "5 4");
        svg.appendChild(path);
    }
}
