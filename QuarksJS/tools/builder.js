// Known items list (populated from existing items)
const existingIds = {
    items: new Set(),
    recipes: new Set(),
    groups: new Set()
};
const groups = new Set();

// Load existing items from the included items.js array
function loadExistingItems() {
    try {
        existingIds.items.clear();

        Object.values(items).forEach(x => {
            if(existingIds.items.has(x.id)){console.warn('DUPLICATE ITEM:' + x.id);}
            existingIds.items.add(x.id)
        });
        console.log(`Successfully loaded ${existingIds.items.size} existing recipe IDs from recipes array`);
    } catch (error) {
        console.error('Failed to load recipes from included recipes.js:', error);
    }
}


// Load existing recipes from the included recipes.js array
function loadExistingRecipes() {
    try {
        existingIds.recipes.clear();

        recipes.forEach(x => {
            if(existingIds.recipes.has(x.id)){console.warn('DUPLICATE RECIPE:' + x);}
            existingIds.recipes.add(x.id)
        });
        console.log(`Successfully loaded ${existingIds.recipes.size} existing recipe IDs from recipes array`);
    } catch (error) {
        console.error('Failed to load recipes from included recipes.js:', error);
    }
}


/*
 * KNOWN DUPLICATE ROUTES:
 * m_2V:
    * Path 1 (direct): M_0 → human (M_d) → woodHuman (m_2W) → paper (m_2V)
    * Path 2 (via industrial): M_0 → human (M_d) → industrial (m_2Y) → paperMaking (m_2X) → paper (m_2V)
 *
 *
 */

// Load existing groups from the included data.js variables
function loadExistingDataGroups() {
    try {
        existingIds.groups.clear();

        tabs.forEach(x => loadDataGroup(x));
        console.log(`Successfully loaded ${existingIds.groups.size} existing group IDs from data.js variables`);

    } catch (error) {
        console.error('Failed to load groups from included data.js:', error);
    }
}

function loadDataGroup(group){
    try{
        if(group.id.startsWith('m_')){
            if(existingIds.groups.has(group.id)){console.warn('POSSIBLE DUPLICATE GROUP:' + group.id);}
            existingIds.groups.add(group.id);
            groups.add(group.n);
        }
        if(group.c?.length){
            group.c.forEach(x => loadDataGroup(x));
        }
    } catch (error) {
        console.error('Failed to load group from included data.js:', group, error);
    }
}

//Takes in a number and converts to base62 QuarksJS id style
function getId(x){
    // QuarksJS ID pattern: 0-9, a-z, A-Z, then 10-19, 1a-1z, 1A-1Z, 20-29, 2a-2z, 2A-2Z, etc.
    const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

    let output = '';
    while(x >= 62){
            output += chars[x%chars.length];
            x = Math.floor(x/chars.length);
    }
    output += chars[x];
    return output.split('').reverse().join('');
}

// Generate next available ID following QuarksJS pattern
function getNextAvailableId(type) {
    const existingSet = existingIds[type];
    const prefix = type === 'recipes' ? 'r_' : (type === 'groups' ? 'm_' : '');

    console.log(type);
    const expected = existingSet.size;
    let hits = 0;
    let x = 0;
    let needle = '';
    while(hits < expected &&  x < expected*2){
        needle = prefix+getId(x);
        if(existingSet.has(needle)){hits++;}
        else{console.warn(`MISSING ${type}:`, x, needle);}
        x++;
    }
    if(hits < expected){console.warn("SOMETHING WRONG BOSSMAN", x, hits, expected);}
    const next = prefix+getId(x);
    console.log(`NEXT ${type}:`, next);

    return next;
}

// Auto-fill ID field with next available ID
function autoFillId(type) {
    const fieldMap = {
        'items': 'itemId',
        'recipes': 'recipeId',
        'groups': 'groupId'
    };

    const fieldId = fieldMap[type];
    if (fieldId) {
        const nextId = getNextAvailableId(type);
        document.getElementById(fieldId).value = nextId;
    }
}

function populateItemSelectors() {
    const selectors = document.querySelectorAll('.item-selector');
    selectors.forEach(select => {
        // Clear existing options except first
        while (select.children.length > 1) {
            select.removeChild(select.lastChild);
        }

        // Add items
        for(const [k,v] of Object.keys(items)) {
            const option = document.createElement('option');
            option.value = k;
            option.textContent = v.n;
            select.appendChild(option);
        };
    });
}

function showTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
    });

    // Remove active class from all tabs
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });

    // Show selected tab content
    document.getElementById(tabName).classList.add('active');

    // Add active class to clicked tab
    event.target.classList.add('active');

    // Load existing IDs dynamically based on active tab
    if (tabName === 'items') {
        document.getElementById('itemId').placeholder = `Next: ${getNextAvailableId('items')}`;
    } else if (tabName === 'recipes') {
        document.getElementById('recipeId').placeholder = `Next: ${getNextAvailableId('recipes')}`;
        populateItemSelectors(); // Update recipe dropdowns with fresh items
    } else if (tabName === 'group') {
        document.getElementById('groupId').placeholder = `Next: ${getNextAvailableId('groups')}`;
    }
}

function generateItem() {
    let id = document.getElementById('itemId').value.trim();
    const symbol = document.getElementById('itemSymbol').value.trim();
    const name = document.getElementById('itemName').value.trim();
    const unlocked = document.getElementById('itemUnlocked').value === 'true';
    const massValue = parseFloat(document.getElementById('massValue').value);
    const massUnit = document.getElementById('massUnit').value;

    // Auto-populate ID if empty
    if (!id) {
        id = getNextAvailableId('items');
        document.getElementById('itemId').value = id;
    }

    // Validation
    if (!symbol || !name || isNaN(massValue) || massValue < 0) {
        alert('Please fill in all required fields with valid values.');
        return;
    }

    // Check for duplicate ID
    if (existingIds.items.has(id)) {
        alert(`Item ID '${id}' already exists! Try: ${getNextAvailableId('items')}`);
        return;
    }

    // Generate the item code
    const massObj = `{${massUnit}: ${massValue}}`;
    const itemCode = `\t${id}: { id:'${id}', s:'${symbol}', n: '${name}', u: ${unlocked}, m: new Amount(${massObj})},`;

    // Display output
    const output = document.getElementById('itemOutput');
    output.style.display = 'block';
    output.textContent = `// Add this to items.js in the items object:\n${itemCode}`;

    // mark ID as used
    existingIds.items.add(id);
    populateItemSelectors();

    // Update placeholder for next item
    document.getElementById('itemId').placeholder = `Next: ${getNextAvailableId('items')}`;
}

function clearItemForm() {
    document.getElementById('itemForm').reset();
    document.getElementById('itemOutput').style.display = 'none';
}

function addInputItem() {
    const container = document.getElementById('inputItems');
    const newItem = createRecipeItemElement();
    container.appendChild(newItem);
}

function addOutputItem() {
    const container = document.getElementById('outputItems');
    const newItem = createRecipeItemElement();
    container.appendChild(newItem);
}

function createRecipeItemElement() {
    const div = document.createElement('div');
    div.className = 'recipe-item';
    div.innerHTML = `
    <select class="item-selector">
    <option value="">Select item...</option>
    </select>
    <input type="number" placeholder="Amount" min="1" value="1" class="item-amount">
    <button type="button" class="btn btn-danger" onclick="removeRecipeItem(this)">Remove</button>
    `;

    // Populate the new selector
    const select = div.querySelector('.item-selector');
    console.log(items);
    for(const [k,v] of Object.entries(items)){
        const option = document.createElement('option');
        option.value = k;
        option.textContent = v?.n;
        select.appendChild(option);
    };

    return div;
}

function addCalculatorItem() {
    const container = document.getElementById('calculatorItems');
    const newItem = createCalculatorItemElement();
    container.appendChild(newItem);
}

function createCalculatorItemElement() {
    const div = document.createElement('div');
    div.className = 'calculator-item';
    div.innerHTML = `
    <select class="calculator-selector">
    <option value="">Select item...</option>
    </select>
    <input type="number" placeholder="Amount" min="1" value="1" class="calculator-amount">
    <button type="button" class="btn btn-danger" onclick="removeRecipeItem(this)">Remove</button>
    `;

    // Populate the new selector
    const select = div.querySelector('.calculator-selector');
    for(const [k,v] of Object.entries(items)){
        const option = document.createElement('option');
        option.value = k;
        option.textContent = v?.n;
        select.appendChild(option);
    };

    return div;
}

function calculateMass() {
    let sum = new Amount();
    const calcItems = Array.from(document.getElementById('calculatorItems').childNodes);
    for(let item of calcItems){
        const id = item.querySelector('.calculator-selector').value;
        const a = items[id].m;
        const amount = Number(item.querySelector('.calculator-amount').value);
        console.log(a, amount);

        let temp = null;
        const mass = new Amount().add(a, false);
        temp = mass.scale(amount, false);
        sum.add(temp, false);
    }
    console.log(sum);
    delete sum.content;
    const asdf = JSON.stringify(sum, null, 2);
    console.log(asdf);
    document.getElementById('calculatorOutput').textContent = asdf;
}

function removeRecipeItem(button) {
    const container = button.parentElement.parentElement;
    if (container.children.length > 1) {
        button.parentElement.remove();
    } else {
        alert('At least one item is required.');
    }
}

function generateRecipe() {
    let recipeId = document.getElementById('recipeId').value.trim();

    // Auto-populate ID if empty
    if (!recipeId) {
        recipeId = getNextAvailableId('recipes');
        document.getElementById('recipeId').value = recipeId;
    }

    // Check for duplicate ID
    if (existingIds.recipes.has(recipeId)) {
        alert(`Recipe ID '${recipeId}' already exists! Try: ${getNextAvailableId('recipes')}`);
        return;
    }

    // Collect input items
    const inputItems = [];
    const inputContainer = document.getElementById('inputItems');
    const inputElements = inputContainer.querySelectorAll('.recipe-item');

    inputElements.forEach(element => {
        const itemId = element.querySelector('.item-selector').value;
        console.log(itemId);
        const itemName = Object.entries(items).find(([k,v]) => v.id === itemId)[0];
        const amount = parseInt(element.querySelector('.item-amount').value);
        if (itemId && amount > 0) {
            inputItems.push({id: itemName, amount: amount});
        }
    });

    // Collect output items
    const outputItems = [];
    const outputContainer = document.getElementById('outputItems');
    const outputElements = outputContainer.querySelectorAll('.recipe-item');

    outputElements.forEach(element => {
        const itemId = element.querySelector('.item-selector').value;
        const itemName = Object.entries(items).find(([k,v]) => v.id === itemId)[0];
        const amount = parseInt(element.querySelector('.item-amount').value);
        if (itemId && amount > 0) {
            outputItems.push({id: itemName, amount: amount});
        }
    });

    if (outputItems.length === 0) {
        alert('At least one output item is required.');
        return;
    }

    // Generate recipe code
    let inputCode = inputItems.map(item => `{f:items.${item.id}, a:${item.amount}}`).join(', ');
    let outputCode = outputItems.map(item => `{f:items.${item.id}, a:${item.amount}}`).join(', ');

    const recipeCode = `\t{id:'${recipeId}', i:[${inputCode}], o:[${outputCode}]},`;

    // Display output
    const output = document.getElementById('recipeOutput');
    output.style.display = 'block';
    output.textContent = `// Add this to recipes.js in the recipes array:\n${recipeCode}`;

    // Mark ID as used and update placeholder
    existingIds.recipes.add(recipeId);
    document.getElementById('recipeId').placeholder = `Next: ${getNextAvailableId('recipes')}`;
}

function clearRecipeForm() {
    document.getElementById('recipeForm').reset();
    document.getElementById('recipeOutput').style.display = 'none';

    // Reset to single input/output items
    const inputContainer = document.getElementById('inputItems');
    const outputContainer = document.getElementById('outputItems');
}

function addDataChild() {
    const container = document.getElementById('groupChildren');
    const div = document.createElement('div');
    div.className = 'recipe-item';
    div.innerHTML = `
    <select class="group-child-selector">
    <option value="">Select item or group...</option>
    </select>
    <button type="button" class="btn btn-danger" onclick="removeRecipeItem(this)">Remove</button>
    `;

    // Add items and groups to selector
    const select = div.querySelector('.group-child-selector');
    console.log(select);
    // Add items
    const itemGroup = document.createElement('optgroup');
    itemGroup.label = 'Items';

    for(const [k,v] of Object.entries(items)) {
        const option = document.createElement('option');
        option.value = k;
        option.textContent = v.n;
        itemGroup.appendChild(option);
    };
    select.appendChild(itemGroup);
    // Add groups
    const groupGroup = document.createElement('optgroup');
    groupGroup.label = 'Groups';

    groups.forEach(x=>{
        const option = document.createElement('option');
        option.value = x;
        option.textContent = x;
        groupGroup.appendChild(option);
    });
    select.appendChild(groupGroup);

    container.appendChild(div);
}

function generateDataGroup() {
    let id = document.getElementById('groupId').value.trim();
    const name = document.getElementById('groupName').value.trim();
    const unlocked = document.getElementById('groupUnlocked').value === 'true';
    const info = document.getElementById('groupInfo').value.trim();

    // Auto-populate ID if empty
    if (!id) {
        id = getNextAvailableId('groups');
        document.getElementById('groupId').value = id;
    }

    if (!name) {
        alert('Group Name is required.');
        return;
    }

    // Check for duplicate ID
    if (existingIds.groups.has(id)) {
        alert(`Data Group ID '${id}' already exists! Try: ${getNextAvailableId('groups')}`);
        return;
    }

    // Collect children
    const children = [];
    const childElements = document.querySelectorAll('#groupChildren .recipe-item');

    childElements.forEach(element => {
        const childValue = element.querySelector('.group-child-selector').value;
        if (childValue) {
            children.push(childValue);
        }
    });

    // Generate info array
    let infoArray = "[]";
    if (info) {
        const infoItems = info.split('|').map(item => item.trim()).filter(item => item.length > 0);
        if (infoItems.length > 0) {
            infoArray = `['${infoItems.join("', '")}']`;
        }
    }

    // Generate children array
    let childrenCode = "";
    if (children.length > 0) {
        childrenCode = children.join(',');
    }

    const groupCode = `const ${id.replace('m_', '')} = {\n\tid:'${id}', n:'${name}', u:${unlocked}, c:[${childrenCode}],\n\tinfo: ${infoArray}\n};`;

    // Display output
    const output = document.getElementById('groupOutput');
    output.style.display = 'block';
    output.textContent = `// Add this to group.js:\n${groupCode}`;

    // Mark ID as used and update placeholder
    document.getElementById('groupId').placeholder = `Next: ${getNextAvailableId('groups')}`;
}

function clearDataForm() {
    document.getElementById('groupForm').reset();
    document.getElementById('groupOutput').style.display = 'none';
}

// Initialize the tool
document.addEventListener('DOMContentLoaded', function() {
    loadExistingItems();
    loadExistingRecipes();
    loadExistingDataGroups();
    Object.keys(existingIds).forEach(x => getNextAvailableId(x));

    document.getElementById('itemId').placeholder = `Next: ${getNextAvailableId('items')}`;
    document.getElementById('recipeId').placeholder = `Next: ${getNextAvailableId('recipes')}`;
    document.getElementById('groupId').placeholder = `Next: ${getNextAvailableId('groups')}`;
});
