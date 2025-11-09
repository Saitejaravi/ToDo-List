/* Simple responsive to-do app with localStorage */
(function(){
    const STORAGE_KEY = 'todo-list-v1';
    const form = document.getElementById('task-form');
    const input = document.getElementById('task-input');
    const tasksEl = document.getElementById('tasks');
    const priorityEl = document.getElementById('priority');
    const dueDateEl = document.getElementById('due-date');
    const stats = document.getElementById('stats');
    const clearBtn = document.getElementById('clear-completed');
    const exportBtn = document.getElementById('export');
    const filterBtns = document.querySelectorAll('[data-filter]');

    let tasks = load();
    let filter = 'all';

    // Render initially
    render();

    // --- events ---
    form.addEventListener('submit', e => {
    e.preventDefault();
    addTask();
    });

    clearBtn.addEventListener('click', () => {
    if(!confirm('Clear all completed tasks?')) return;
    tasks = tasks.filter(t => !t.completed);
    save(); render();
    });

    exportBtn.addEventListener('click', () => {
    const data = JSON.stringify(tasks, null, 2);
    const blob = new Blob([data], {type:'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'todos.json'; document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
    });

    filterBtns.forEach(b => b.addEventListener('click', ()=>{filter=b.dataset.filter; render();}));

    // --- functions ---
    function addTask(){
    const text = input.value.trim();
    if(!text){
        input.focus();
        input.setCustomValidity('Please enter a task.');
        input.reportValidity();
        input.setCustomValidity('');
        return;
    }
    const task = {
        id: Date.now().toString(36) + Math.random().toString(36).slice(2,8),
        text,
        priority: priorityEl.value,
        due: dueDateEl.value || null,
        completed: false,
        createdAt: new Date().toISOString()
    };
    tasks.unshift(task); // newest first
    save(); render();
    form.reset(); input.focus();
    }

    function toggleComplete(id){
    const t = tasks.find(x=>x.id===id); if(!t) return;
    t.completed = !t.completed; save(); render();
    }

    function deleteTask(id){
    if(!confirm('Delete this task?')) return;
    tasks = tasks.filter(x=>x.id!==id); save(); render();
    }

    function editTask(id){
    const t = tasks.find(x=>x.id===id); if(!t) return;
    // simple prompt edit (keeps UI simple and accessible). Could be improved to inline editing.
    const newText = prompt('Edit task description', t.text);
    if(newText===null) return; // cancelled
    const trimmed = newText.trim();
    if(!trimmed){ alert('Task description cannot be empty'); return; }
    t.text = trimmed;
    save(); render();
    }

    function save(){
    try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
    catch(e){ console.warn('Could not save to localStorage', e); }
    }

    function load(){
    try{
        const raw = localStorage.getItem(STORAGE_KEY);
        if(!raw) return [];
        const parsed = JSON.parse(raw);
        if(!Array.isArray(parsed)) return [];
        return parsed;
    } catch(e){ console.warn('Load error', e); return []; }
    }

    function render(){
    tasksEl.innerHTML = '';
    const visible = tasks.filter(task=>{
        if(filter==='all') return true;
        if(filter==='active') return !task.completed;
        if(filter==='completed') return task.completed;
    });

    if(visible.length===0){
        const empty = document.createElement('div');
        empty.className = 'muted';
        empty.style.padding='18px';
        empty.textContent = 'No tasks — add one above.';
        tasksEl.appendChild(empty);
    }

    visible.forEach(task => tasksEl.appendChild(renderTaskEl(task)));
    updateStats();
    }

    function renderTaskEl(task){
    const el = document.createElement('div');
    el.className = 'task' + (task.completed? ' completed':'');

    const checkbox = document.createElement('input');
    checkbox.type='checkbox'; checkbox.checked = task.completed; checkbox.setAttribute('aria-label','Toggle complete');
    checkbox.addEventListener('change', ()=>toggleComplete(task.id));

    const title = document.createElement('div');
    title.className='title';
    const p = document.createElement('p'); p.textContent = task.text; title.appendChild(p);

    const meta = document.createElement('div'); meta.className='meta';
    if(task.due){
        const due = document.createElement('span'); due.textContent = `Due: ${task.due}`; meta.appendChild(due);
    }
    const pr = document.createElement('span'); pr.className = 'chip ' + task.priority; pr.textContent = task.priority;
    meta.appendChild(pr);

    // actions
    const actions = document.createElement('div'); actions.className='actions';
    const editBtn = document.createElement('button'); editBtn.className='ghost'; editBtn.textContent='Edit'; editBtn.addEventListener('click', ()=>editTask(task.id));
    const delBtn = document.createElement('button'); delBtn.className='ghost'; delBtn.textContent='Delete'; delBtn.addEventListener('click', ()=>deleteTask(task.id));

    // double-click to edit
    el.addEventListener('dblclick', ()=>editTask(task.id));

    el.appendChild(checkbox);
    el.appendChild(title);
    el.appendChild(meta);
    actions.appendChild(editBtn); actions.appendChild(delBtn);
    el.appendChild(actions);

    return el;
    }

    function updateStats(){
    const total = tasks.length;
    const done = tasks.filter(t=>t.completed).length;
    stats.textContent = `${total} task${total===1?'':'s'} • ${done} completed`;
    }

    // expose some helpers for dev console
    window._todo = {addTask, save, load, tasks};

})();