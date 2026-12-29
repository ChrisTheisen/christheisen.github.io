let map = new graph();

function hideGraph(){
    const gw = getUIElement('graphWrapper');
    gw.classList.add('hide');
}

function showGraph(itemID){
    const gw = getUIElement('graphWrapper');
    gw.classList.remove('hide');

    map = new graph(itemID);
    map.generateGraph();
    hideRecipe();
}

function updateGraph(){
    map.init();
    map.generateGraph();
}

function graph(itemID){
    if(!itemID){return;}

    this.svg = getUIElement('graph');
    this.up = 0;
    this.down = 0;
    this.rows = this.up + this.down + 1;
    this.showLocked = false;

    this.item = game.inventory.children[itemID];
    this.init();
}

graph.prototype.init = function(){
    this.svg.innerHTML = '';
    const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
    defs.innerHTML = `
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5"
    markerWidth="6" markerHeight="6" orient="auto-start-reverse">
    <path d="M 0 1 L 10 5 L 0 9 z" fill="context-stroke" />
    </marker>
    `;
    this.svg.appendChild(defs);

    this.sources = [];

    this.up = Number(getUIElement('graphUp').value);
    this.down = getUIElement('graphDown').checked ? 1 : 0;
    this.showLocked = getUIElement('graphLocked').checked;

    this.sources.push({t:this.up, items:[{id:this.item.f.id, r:null}] });
    this.getUp(this.item, this.up-1);
    this.getDown(this.item, this.up+1);


    const min = Math.min(...this.sources.filter(x => x.items.length > 0).map(x => x.t));
    const max = Math.max(...this.sources.filter(x => x.items.length > 0).map(x => x.t));

    for(let i=0;i<this.sources.length;i++){
        if(this.sources[i].t < min){
            this.sources.splice(i--, 1);
            continue;
        }
        if(this.sources[i].t > max){
            this.sources.splice(i--, 1);
            continue;
        }

        this.sources[i].t-=min
    }
    this.sources.sort((a,b) => a.t - b.t);
    this.rows = this.sources.length;

    const maxItems = Math.max(...this.sources.map(x => x.items.length));
    this.canvasW = Math.max(1000, maxItems * 400);
    const scale = this.svg.getBoundingClientRect().height / 1000;

    this.svg.setAttribute('width', this.canvasW * scale);
    this.svg.setAttribute('viewBox', `0 0 ${this.canvasW} 1000`);

    this.rowH = 1000 / (this.rows*3);
}

graph.prototype.generateGraph = function(){
    const svg = getUIElement('graph');
    this.drawItemRows();
    this.drawRecipes();
}

graph.prototype.drawItemRows = function(){
    let c = 0;
    this.sources.forEach(x => this.drawItemRow(x));
}

graph.prototype.drawItemRow = function(row){
    const step = this.canvasW / row.items.length;
    const w = step * .8;
    const y = (row.t * 3) * this.rowH + this.rowH/2

    for(let i=0; i<row.items.length;i++){
        const ww = Math.min(w, 500);
        const x = i*step + (step*.1) + (w-ww)/2;//slight shift to center

        const inv = game.inventory.children[row.items[i].id];
        const text = inv.f.n;
        const c = inv.f.id !== this.item.f.id ? '#0065FF' : '#FFFFFF';
        const r = this.createRect(x, y, ww, this.rowH, c);
        const t = this.createText(x+(ww / 2), y + (this.rowH/2), text, c);

        row.items[i].r = {x:x,y:y,w:ww,h:this.rowH};
        r.id = `graph_rect_${inv.f.id}`;
        r.style.cursor = 'pointer';
        addUIEventListener(r, () => showGraph(inv.f.id));
        t.id = `graph_text_${inv.f.id}`;
        t.style.cursor = 'pointer';
        addUIEventListener(t, () => showGraph(inv.f.id));
    };
}

graph.prototype.drawRecipes = function(){
    this.sources.forEach(x => this.drawRowRecipes(x));
}
graph.prototype.drawRowRecipes = function(row){
    //we are just looking at arrows down
    if(row.t === 0){return;}

    const total = row.items.reduce((o, c) => o + (game.inventory.children[c.id].g.filter(x => this.showLocked || x.i.every(y => y.inv.f.u))).length, 0);
    let c = 1;
    row.items.forEach(i => {
       const inv = game.inventory.children[i.id];
       inv.g.forEach(g => {
           if(!this.showLocked && !g.i.every(x=>x.inv.f.u)){return;}
           this.drawRowRecipe(row, total, c++, g);
       });
    });


}
graph.prototype.drawRowRecipe = function(row, max, c, recipe){
    const x = this.canvasW / (max+1) * c;
    const y = (row.t * 3) * this.rowH - (this.rowH * .5);
    const r = 30;
    const circle = this.createCircle(x,y,r,'#0065FF');

    recipe.o.forEach(o => {
        const item = row.items.find(b => b.id === o.inv.f.id);
        if(!item){return;}//not all items mapped, just direct to/from selected item

        const b = {x:item.r.x+item.r.w/2, y:item.r.y};
        const a = {x:x, y:y+r};

        this.createConnector(a,b,null,null,'#3365FF');
    });

    const prev = this.sources.find(x => x.t === row.t-1);
    if(!prev){return;}

    recipe.i.forEach(i => {
        const item = prev.items.find(b => b.id === i.inv.f.id);
        if(!item){return;}//not all items mapped, just direct to/from selected item

        const a = {x:item.r.x+item.r.w/2, y:item.r.y+item.r.h};
        const b = {x:x, y:y-r};

        this.createConnector(a,b,null,null,'#3365FF');
    });


    circle.style.cursor = 'pointer';
    addUIEventListener(circle, () => {
        const t = game.transmuters.find(x => x.id === recipe.id);
        const grw = getUIElement('graphRecipeWrapper');
        const gr = getUIElement('graphRecipe');

        gr.replaceChildren();
        t.render(gr);
        t.update();
        t.i.forEach(x=>x.inv.update());
        t.o.forEach(x=>x.inv.update());

        console.log(t);

        grw.classList.remove('hide');
    });

}


graph.prototype.createCircle = function(x,y,r,c){
    const i = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    i.setAttribute("cx",x);
    i.setAttribute("cy",y);
    i.setAttribute("r",r);
    i.setAttribute("stroke",c);
    this.svg.appendChild(i);
    return i;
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

graph.prototype.createConnector = function(a, b, aText, bText, c) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;

    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    let d;

    const midY = a.y + dy * 0.5;
    d = `M ${a.x} ${a.y} C ${a.x} ${midY}, ${b.x} ${midY}, ${b.x} ${b.y}`;

    path.setAttribute('d', d);
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', c);
    path.setAttribute('stroke-width', '2');
    path.setAttribute('marker-end', 'url(#arrow)');
    this.svg.appendChild(path);

    if (aText != null) {
        this.createText(a.x, a.y-18, aText, c);
    }
    if (bText != null) {
        this.createText(b.x, b.y+18, bText, c);
    }
};

graph.prototype.getUp = function(item, t){
    if(t < 0){return;}
    //for each input add to tier row data
    let row = this.sources.find(x => x.t === t);
    if(!row){
       row = {t:t, items:[]};
       this.sources.push(row);
    }

    item.g.forEach(g => {
        g.i.forEach(i => {
            if(this.showLocked || i.inv.f.u){
                if(!row.items.some(x => x.id === i.inv.f.id)){
                    row.items.push({id: i.inv.f.id, r:null});
                    this.getUp(i.inv, t-1);
                }
            }
        });
    });
}
graph.prototype.getDown = function(item, t){
    if(!this.down){return;}
    let row = this.sources.find(x => x.t === t);
    if(!row){
        row = {t:t, items:[]};
        this.sources.push(row);
    }

    item.i.forEach(g => {
        g.o.forEach(i => {
            if(this.showLocked || i.inv.f.u){
                console.log(i);
                if(!row.items.some(x => x.id === i.inv.f.id)){
                    row.items.push({id: i.inv.f.id, r:null});
                }
            }
        });
    });
}
