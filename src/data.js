// Data layer using localStorage with simple in-memory cache
(function(){
  const LS_KEY = 'epms_state_v1';
  const defaultState = {
    sequences: { employee: 0, invoice: 0, department: 0, project: 0, leave: 0 },
    users: [], // derived from employees
    employees: [], // {id, code ERxxxx, name, email, contact, departmentId, joiningDate, managerId, leaveBalance}
    departments: [], // {id, name, headId, location}
    projects: [], // proposals {id, name, managerId, budget, submissionDate, status, approvals:{manager:false, finance:false}, team:[{employeeId, role}]}
    invoices: [], // {id, number INVxxx, clientName, amount, dueDate, status, projectId}
    leaves: [], // {id, employeeId, type, startDate, endDate, reason, status}
    roles: ['Admin','Manager','Employee']
  };

  function load(){
    try {
      const txt = localStorage.getItem(LS_KEY);
      if(!txt) return JSON.parse(JSON.stringify(defaultState));
      const s = JSON.parse(txt);
      return Object.assign(JSON.parse(JSON.stringify(defaultState)), s);
    } catch(e){
      console.error('load state error', e);
      return JSON.parse(JSON.stringify(defaultState));
    }
  }
  function save(){ localStorage.setItem(LS_KEY, JSON.stringify(state)); }

  let state = load();

  // ID helpers
  function nextSeq(key){ state.sequences[key] = (state.sequences[key]||0) + 1; save(); return state.sequences[key]; }
  function pad(num, width){ return String(num).padStart(width, '0'); }
  function nextEmployeeCode(){ return 'ER' + pad(nextSeq('employee'), 4); }
  function nextInvoiceNumber(){ return 'INV' + pad(nextSeq('invoice'), 3); }

  // Lookups
  function getDepartmentName(id){ const d = state.departments.find(x=>x.id===id); return d? d.name : ''; }
  function getEmployeeName(id){ const e = state.employees.find(x=>x.id===id); return e? e.name : ''; }
  function getProjectName(id){ const p = state.projects.find(x=>x.id===id); return p? p.name : ''; }

  // Validation helpers
  function isEmail(str){ return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str); }
  function isNumeric(str){ return /^\d+$/.test(str); }

  // CRUD operations with validations
  const api = {
    state: ()=>state,
    resetAll: ()=>{ state = JSON.parse(JSON.stringify(defaultState)); save(); },

    // Employees
    addEmployee: (data)=>{
      // validations
      if(!isEmail(data.email)) throw new Error('Invalid email format');
      if(!isNumeric(data.contact)) throw new Error('Contact must be numeric');
      const join = dayjs(data.joiningDate);
      if(!join.isValid() || join.isAfter(dayjs(), 'day')) throw new Error('Joining date cannot be in the future');

      // auto code
      const code = nextEmployeeCode();
      const id = crypto.randomUUID();
      const employee = { id, code, name: data.name.trim(), email: data.email.trim(), contact: data.contact.trim(), departmentId: data.departmentId||'', joiningDate: join.format('YYYY-MM-DD'), managerId: data.managerId||'', leaveBalance: 20 };

      state.employees.push(employee);
      save();
      return employee;
    },
    listEmployees: ()=> state.employees.slice(),

    // Departments
    addDepartment: (data)=>{
      if(state.departments.some(d=> d.name.trim().toLowerCase() === data.name.trim().toLowerCase())) throw new Error('Department name must be unique');
      if(data.headId && !state.employees.some(e=> e.id===data.headId)) throw new Error('Department head must be an existing employee');
      const id = crypto.randomUUID();
      const dept = { id, name: data.name.trim(), headId: data.headId||'', location: (data.location||'').trim() };
      state.departments.push(dept); save(); return dept;
    },
    listDepartments: ()=> state.departments.slice(),

    // Projects (Proposals)
    addProject: (data)=>{
      const budget = Number(data.budget);
      if(!(budget>0)) throw new Error('Budget must be a positive number');
      const sub = dayjs(data.submissionDate);
      if(!sub.isValid() || sub.isBefore(dayjs(), 'day')) throw new Error('Submission date cannot be in the past');
      if(!Array.isArray(data.team) || data.team.length===0) throw new Error('At least one team member is required');

      const id = crypto.randomUUID();
      const proj = { id, name: data.name.trim(), managerId: data.managerId, budget, submissionDate: sub.format('YYYY-MM-DD'), status: 'Submitted', approvals: { manager: false, finance: false }, team: data.team.map(t=>({employeeId:t.employeeId, role:(t.role||'').trim()})) };
      state.projects.push(proj); save(); return proj;
    },
    updateProjectStatus: (id, updates)=>{
      const p = state.projects.find(x=>x.id===id); if(!p) throw new Error('Project not found');
      Object.assign(p, updates); save(); return p;
    },
    listProjects: ()=> state.projects.slice(),

    // Invoices
    addInvoice: (data)=>{
      const amount = Number(data.amount);
      if(!(amount>0)) throw new Error('Amount must be a positive number');
      const due = dayjs(data.dueDate);
      if(!due.isValid() || due.isBefore(dayjs(), 'day')) throw new Error('Due date cannot be in the past');
      // auto number unique
      const number = nextInvoiceNumber();
      const id = crypto.randomUUID();
      const inv = { id, number, clientName: data.clientName.trim(), amount, dueDate: due.format('YYYY-MM-DD'), status: data.status||'Pending', projectId: data.projectId };
      state.invoices.push(inv); save(); return inv;
    },
    listInvoices: ()=> state.invoices.slice(),

    // Leaves
    addLeave: (data)=>{
      const start = dayjs(data.startDate), end = dayjs(data.endDate);
      if(!(start.isValid() && end.isValid()) || end.isBefore(start,'day')) throw new Error('End date must be after start date');
      if(!data.leaveType) throw new Error('Leave type must be selected');
      const emp = state.employees.find(e=> e.id===data.employeeId); if(!emp) throw new Error('Employee not found');
      const days = end.diff(start,'day')+1;
      if(emp.leaveBalance < days) throw new Error('Insufficient leave balance');
      const id = crypto.randomUUID();
      const leave = { id, employeeId: emp.id, type: data.leaveType, startDate: start.format('YYYY-MM-DD'), endDate: end.format('YYYY-MM-DD'), reason: (data.reason||'').trim(), status: 'Submitted', days };
      state.leaves.push(leave); save(); return leave;
    },
    listLeaves: ()=> state.leaves.slice(),

    // Lookups
    getDepartmentName,
    getEmployeeName,
    getProjectName,
  };

  window.EPMS = api;
})();
