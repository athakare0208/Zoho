// Main app logic and UI bindings
(function(){
  const sections = document.querySelectorAll('.section');
  const navButtons = document.querySelectorAll('.app-nav button');

  // Simple router
  navButtons.forEach(btn=>{
    btn.addEventListener('click', ()=>{
      navButtons.forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      const id = btn.getAttribute('data-section');
      sections.forEach(s=> s.classList.toggle('visible', s.id===id));
      renderAll();
    });
  });

  // Role & user selection
  const roleSelect = document.getElementById('roleSelect');
  const userSelect = document.getElementById('userSelect');

  function populateUsers(){
    // users derived from employees
    const emps = EPMS.listEmployees();
    userSelect.innerHTML = '';
    for(const e of emps){
      const opt = document.createElement('option');
      opt.value = e.id; opt.textContent = `${e.name} (${e.code})`;
      userSelect.appendChild(opt);
    }
  }

  roleSelect.addEventListener('change', ()=>{
    applyRoleView();
  });
  userSelect.addEventListener('change', ()=>{
    applyRoleView();
  });

  function getCurrentRole(){ return roleSelect.value; }
  function getCurrentUserId(){ return userSelect.value||''; }

  function hasPermission(entity, action){
    const role = getCurrentRole();
    if(role==='Admin') return true;
    if(role==='Manager'){
      // managers can view/edit employee and project records
      return ['view','create','edit'].includes(action) && ['employee','project','department','leave','invoice','report'].includes(entity);
    }
    if(role==='Employee'){
      // employees can only view own records; editing restricted in handlers
      return action==='view';
    }
    return false;
  }

  function guard(entity, action){
    if(!hasPermission(entity, action)) throw new Error('Permission denied');
  }

  // Populate lookups
  function populateLookups(){
    // Departments
    const deptSelects = [document.getElementById('empDeptSelect'), document.getElementById('employeeDeptFilter'), document.getElementById('leaveDeptFilter'), document.getElementById('reportEmpDept')];
    const depts = EPMS.listDepartments();
    for(const sel of deptSelects){ if(!sel) continue; sel.innerHTML = '<option value="">All Departments</option>'; }
    if(document.getElementById('empDeptSelect')) document.getElementById('empDeptSelect').innerHTML = '';

    for(const d of depts){
      const opt1 = new Option(d.name, d.id);
      const opt2 = new Option(d.name, d.id);
      const opt3 = new Option(d.name, d.id);
      const opt4 = new Option(d.name, d.id);
      const opt5 = new Option(d.name, d.id);
      if(document.getElementById('empDeptSelect')) document.getElementById('empDeptSelect').appendChild(new Option(d.name, d.id));
      document.getElementById('employeeDeptFilter').appendChild(opt1);
      document.getElementById('leaveDeptFilter').appendChild(opt2);
      document.getElementById('reportEmpDept').appendChild(opt3);
    }

    // Employees
    const managerSel = document.getElementById('empManagerSelect');
    const deptHeadSel = document.getElementById('deptHeadSelect');
    const projManagerSel = document.getElementById('projManagerSelect');
    const leaveEmployeeSel = document.getElementById('leaveEmployeeSelect');

    const emps = EPMS.listEmployees();
    for(const sel of [managerSel, deptHeadSel, projManagerSel, leaveEmployeeSel]){ if(sel) sel.innerHTML = '<option value="">None</option>'; }
    for(const e of emps){
      const opt = new Option(`${e.name} (${e.code})`, e.id);
      if(managerSel) managerSel.appendChild(opt.cloneNode(true));
      if(deptHeadSel) deptHeadSel.appendChild(opt.cloneNode(true));
      if(projManagerSel) projManagerSel.appendChild(opt.cloneNode(true));
      if(leaveEmployeeSel){
        // For leave, default to current user when Employee role selected
        leaveEmployeeSel.appendChild(opt.cloneNode(true));
      }
      // also populate invoice project select below after projects are loaded
    }

    // Projects for invoice form
    const invoiceProjectSelect = document.getElementById('invoiceProjectSelect');
    if(invoiceProjectSelect){
      invoiceProjectSelect.innerHTML = '';
      for(const p of EPMS.listProjects()){
        invoiceProjectSelect.appendChild(new Option(p.name, p.id));
      }
    }
  }

  // Forms: Employee
  document.getElementById('employeeForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    try{
      guard('employee','create');
      const fd = new FormData(e.target);
      const data = Object.fromEntries(fd.entries());
      const payload = {
        name: data.name,
        email: data.email,
        contact: data.contact,
        departmentId: data.departmentId,
        joiningDate: data.joiningDate,
        managerId: data.managerId || ''
      };
      const emp = EPMS.addEmployee(payload);
      e.target.reset();
      populateUsers();
      refreshEmployees();
      populateLookups();
      alert(`Employee ${emp.code} created`);
    } catch(err){ alert(err.message); }
  });

  function refreshEmployees(){
    const tbody = document.querySelector('#employeeTable tbody');
    const search = document.getElementById('employeeSearch').value.toLowerCase();
    const deptFilter = document.getElementById('employeeDeptFilter').value;
    tbody.innerHTML='';
    const rows = EPMS.listEmployees().filter(e=> !deptFilter || e.departmentId===deptFilter).filter(e=> `${e.name} ${e.email} ${e.code}`.toLowerCase().includes(search));
    for(const e of rows){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${e.code}</td>
        <td>${e.name}</td>
        <td>${e.email}</td>
        <td>${e.contact}</td>
        <td>${EPMS.getDepartmentName(e.departmentId)}</td>
        <td>${e.joiningDate}</td>
        <td>${EPMS.getEmployeeName(e.managerId)}</td>
        <td><button class="secondary" data-edit-emp="${e.id}">Edit</button></td>
      `;
      tbody.appendChild(tr);
    }
    document.getElementById('kpiEmployees').textContent = EPMS.listEmployees().length;
  }
  document.getElementById('employeeSearch').addEventListener('input', refreshEmployees);
  document.getElementById('employeeDeptFilter').addEventListener('change', refreshEmployees);

  // Departments
  document.getElementById('departmentForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    try{
      guard('department','create');
      const fd = new FormData(e.target); const data = Object.fromEntries(fd.entries());
      const dept = EPMS.addDepartment({ name: data.name, headId: data.headId || '', location: data.location||'' });
      e.target.reset();
      refreshDepartments();
      populateLookups();
      alert(`Department ${dept.name} created`);
    } catch(err){ alert(err.message); }
  });

  function refreshDepartments(){
    const tbody = document.querySelector('#departmentTable tbody');
    const search = document.getElementById('departmentSearch').value.toLowerCase();
    tbody.innerHTML='';
    const rows = EPMS.listDepartments().filter(d=> `${d.name} ${d.location}`.toLowerCase().includes(search));
    for(const d of rows){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${d.name}</td>
        <td>${EPMS.getEmployeeName(d.headId)}</td>
        <td>${d.location}</td>
        <td></td>
      `;
      tbody.appendChild(tr);
    }
    document.getElementById('kpiDepartments').textContent = EPMS.listDepartments().length;
  }
  document.getElementById('departmentSearch').addEventListener('input', refreshDepartments);

  // Projects
  const teamTableBody = document.querySelector('#teamTable tbody');
  document.getElementById('addTeamMemberBtn').addEventListener('click', ()=>{
    const row = document.createElement('tr');
    const empSel = document.createElement('select');
    for(const e of EPMS.listEmployees()) empSel.appendChild(new Option(`${e.name} (${e.code})`, e.id));
    const roleInput = document.createElement('input'); roleInput.placeholder = 'Role';
    const delBtn = document.createElement('button'); delBtn.textContent = 'Remove'; delBtn.type='button'; delBtn.className='secondary';
    delBtn.addEventListener('click', ()=> row.remove());

    const td1 = document.createElement('td'); td1.appendChild(empSel);
    const td2 = document.createElement('td'); td2.appendChild(roleInput);
    const td3 = document.createElement('td'); td3.appendChild(delBtn);
    row.append(td1, td2, td3);
    teamTableBody.appendChild(row);
  });

  document.getElementById('projectForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    try{
      guard('project','create');
      const fd = new FormData(e.target); const data = Object.fromEntries(fd.entries());
      const team = Array.from(teamTableBody.querySelectorAll('tr')).map(tr=>{
        const [empSel, roleInput] = tr.querySelectorAll('select, input');
        return { employeeId: empSel.value, role: roleInput.value };
      });
      const proj = EPMS.addProject({ name: data.name, managerId: data.managerId, budget: data.budget, submissionDate: data.submissionDate, team });
      e.target.reset(); teamTableBody.innerHTML='';
      refreshProjects(); populateLookups();
      // send email notifications (simulated)
      simulateEmail('Project Proposal Submission', `A new project proposal has been submitted. Please review and approve/reject it.`);
      alert(`Project '${proj.name}' submitted`);
    } catch(err){ alert(err.message); }
  });

  function refreshProjects(){
    const tbody = document.querySelector('#projectTable tbody');
    const statusFilter = document.getElementById('projectStatusFilter').value;
    tbody.innerHTML='';
    for(const p of EPMS.listProjects().filter(p=> !statusFilter || p.status===statusFilter)){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${p.name}</td>
        <td>${EPMS.getEmployeeName(p.managerId)}</td>
        <td>$${Number(p.budget).toFixed(2)}</td>
        <td>${p.submissionDate}</td>
        <td>${p.status}</td>
        <td>${p.approvals.manager?'Mgr✓':'Mgr×'} / ${p.approvals.finance?'Fin✓':'Fin×'}</td>
        <td>
          <button class="secondary" data-approve-mgr="${p.id}">Mgr Approve</button>
          <button class="secondary" data-approve-fin="${p.id}">Fin Approve</button>
          <button class="secondary" data-reject="${p.id}">Reject</button>
        </td>
      `;
      tbody.appendChild(tr);
    }
    document.getElementById('kpiProposals').textContent = EPMS.listProjects().length;
    drawCharts();
  }
  document.getElementById('projectStatusFilter').addEventListener('change', refreshProjects);

  document.getElementById('projectTable').addEventListener('click', (e)=>{
    const id = e.target.getAttribute('data-approve-mgr') || e.target.getAttribute('data-approve-fin') || e.target.getAttribute('data-reject');
    if(!id) return;
    const p = EPMS.state().projects.find(x=>x.id===id); if(!p) return;
    if(e.target.hasAttribute('data-approve-mgr')) p.approvals.manager = true;
    if(e.target.hasAttribute('data-approve-fin')) p.approvals.finance = true;
    if(e.target.hasAttribute('data-reject')){ p.approvals.manager=false; p.approvals.finance=false; p.status='Rejected'; }
    if(p.approvals.manager && p.approvals.finance) p.status='Approved'; else if(p.status!=='Rejected') p.status='Under Review';
    EPMS.updateProjectStatus(p.id, { approvals: p.approvals, status: p.status });
    refreshProjects();
  });

  // Invoices
  document.getElementById('invoiceForm').addEventListener('submit', (e)=>{
    e.preventDefault();
    try{
      guard('invoice','create');
      const fd = new FormData(e.target); const data = Object.fromEntries(fd.entries());
      const inv = EPMS.addInvoice({ clientName: data.clientName, amount: data.amount, dueDate: data.dueDate, status: data.status, projectId: data.projectId });
      e.target.reset();
      refreshInvoices();
      // Email notification to client (simulated)
      simulateEmail('Invoice Generation', `Your invoice ${inv.number} for the project ${EPMS.getProjectName(inv.projectId)} has been generated. Please find the details attached.`);
      alert(`Invoice ${inv.number} created`);
    } catch(err){ alert(err.message); }
  });

  function refreshInvoices(){
    const tbody = document.querySelector('#invoiceTable tbody');
    const search = document.getElementById('invoiceSearch').value.toLowerCase();
    tbody.innerHTML='';
    for(const inv of EPMS.listInvoices().filter(i=> `${i.number} ${i.clientName}`.toLowerCase().includes(search))){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${inv.number}</td>
        <td>${inv.clientName}</td>
        <td>${EPMS.getProjectName(inv.projectId)}</td>
        <td>$${Number(inv.amount).toFixed(2)}</td>
        <td>${inv.dueDate}</td>
        <td>${inv.status}</td>
        <td>
          <button class="secondary" data-pdf="${inv.id}">PDF</button>
        </td>
      `;
      tbody.appendChild(tr);
    }
    document.getElementById('kpiInvoices').textContent = EPMS.listInvoices().length;
    drawCharts();
  }
  document.getElementById('invoiceSearch').addEventListener('input', refreshInvoices);

  document.getElementById('invoiceTable').addEventListener('click', (e)=>{
    const id = e.target.getAttribute('data-pdf');
    if(!id) return;
    const inv = EPMS.state().invoices.find(x=>x.id===id);
    const project = EPMS.state().projects.find(x=>x.id===inv.projectId);
    const html = EPMSTemplates.invoiceTemplateHTML(inv, project, 'EPMS Company');
    const printArea = document.getElementById('printArea');
    printArea.innerHTML = html;
    html2pdf().from(printArea).set({ filename: `${inv.number}.pdf` }).save();
  });

  // Leaves
  const leaveForm = document.getElementById('leaveForm');
  const leaveModal = document.getElementById('leaveConfirmModal');
  const leaveConfirmBtn = document.getElementById('confirmLeaveSubmit');
  const leaveCancelBtn = document.getElementById('cancelLeaveSubmit');
  let leavePendingData = null;

  leaveForm.addEventListener('submit', (e)=>{
    e.preventDefault();
    try{
      const fd = new FormData(e.target); const data = Object.fromEntries(fd.entries());
      // Confirmation popup
      leavePendingData = { employeeId: data.employeeId, leaveType: data.leaveType, startDate: data.startDate, endDate: data.endDate, reason: data.reason };
      document.getElementById('leaveConfirmText').textContent = `Are you sure you want to submit a ${data.leaveType} leave from ${data.startDate} to ${data.endDate}?`;
      leaveModal.classList.add('show');
    } catch(err){ alert(err.message); }
  });
  leaveCancelBtn.addEventListener('click', ()=>{ leavePendingData=null; leaveModal.classList.remove('show'); });
  leaveConfirmBtn.addEventListener('click', ()=>{
    if(!leavePendingData) return;
    try{
      guard('leave','create');
      const leave = EPMS.addLeave(leavePendingData);
      leavePendingData=null; leaveModal.classList.remove('show'); leaveForm.reset();
      refreshLeaves();
      // Email notification to manager
      const emp = EPMS.state().employees.find(e=> e.id===leave.employeeId);
      simulateEmail('Leave Request Submission', `${emp.name} has submitted a leave request from ${leave.startDate} to ${leave.endDate}. Please review and approve/reject it.`);
      alert('Leave submitted');
    } catch(err){ alert(err.message); }
  });

  function refreshLeaves(){
    const tbody = document.querySelector('#leaveTable tbody');
    const statusFilter = document.getElementById('leaveStatusFilter').value;
    tbody.innerHTML='';
    for(const l of EPMS.listLeaves().filter(l=> !statusFilter || l.status===statusFilter)){
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${EPMS.getEmployeeName(l.employeeId)}</td>
        <td>${l.type}</td>
        <td>${l.startDate} - ${l.endDate}</td>
        <td>${l.days}</td>
        <td>${l.status}</td>
        <td></td>
      `;
      tbody.appendChild(tr);
    }
    document.getElementById('kpiLeaves').textContent = EPMS.listLeaves().length;
    drawCharts();
  }
  document.getElementById('leaveStatusFilter').addEventListener('change', refreshLeaves);

  // Reports
  document.getElementById('runEmpReport').addEventListener('click', ()=>{
    const dept = document.getElementById('reportEmpDept').value;
    const from = document.getElementById('reportEmpFrom').value;
    const to = document.getElementById('reportEmpTo').value;
    const tbody = document.querySelector('#reportEmpTable tbody');
    tbody.innerHTML='';
    const rows = EPMS.listEmployees().filter(e=> !dept || e.departmentId===dept).filter(e=> !from || e.joiningDate>=from).filter(e=> !to || e.joiningDate<=to);
    for(const e of rows){
      const tr = document.createElement('tr'); tr.innerHTML = `<td>${e.code}</td><td>${e.name}</td><td>${e.email}</td><td>${EPMS.getDepartmentName(e.departmentId)}</td><td>${e.joiningDate}</td>`; tbody.appendChild(tr);
    }
  });

  function refreshReports(){
    // Departments
    const deptBody = document.querySelector('#reportDeptTable tbody'); deptBody.innerHTML='';
    for(const d of EPMS.listDepartments()){
      const tr = document.createElement('tr'); tr.innerHTML = `<td>${d.name}</td><td>${EPMS.getEmployeeName(d.headId)}</td><td>${d.location}</td>`; deptBody.appendChild(tr);
    }
    // Proposals
    const projBody = document.querySelector('#reportProjTable tbody'); projBody.innerHTML='';
    for(const p of EPMS.listProjects()){
      const tr = document.createElement('tr'); tr.innerHTML = `<td>${p.name}</td><td>${EPMS.getEmployeeName(p.managerId)}</td><td>$${Number(p.budget).toFixed(2)}</td><td>${p.status}</td>`; projBody.appendChild(tr);
    }
    // Invoices
    const invBody = document.querySelector('#reportInvTable tbody'); invBody.innerHTML='';
    for(const inv of EPMS.listInvoices()){
      const tr = document.createElement('tr'); tr.innerHTML = `<td>${inv.number}</td><td>${inv.clientName}</td><td>${EPMS.getProjectName(inv.projectId)}</td><td>$${Number(inv.amount).toFixed(2)}</td><td>${inv.status}</td><td><button class=\"secondary\" data-pdf=\"${inv.id}\">PDF</button></td>`; invBody.appendChild(tr);
    }
    // Leaves
    const leaveBody = document.querySelector('#reportLeaveTable tbody'); leaveBody.innerHTML='';
    for(const l of EPMS.listLeaves()){
      const tr = document.createElement('tr'); tr.innerHTML = `<td>${EPMS.getEmployeeName(l.employeeId)}</td><td>${l.type}</td><td>${l.startDate} - ${l.endDate}</td><td>${l.days}</td><td>${l.status}</td>`; leaveBody.appendChild(tr);
    }
  }

  // Dashboard charts
  let charts = {};
  function drawCharts(){
    const ctx1 = document.getElementById('chartEmpByDept');
    const ctx2 = document.getElementById('chartProposalsByStatus');
    const ctx3 = document.getElementById('chartInvoicesMonthly');
    const ctx4 = document.getElementById('chartLeaves');

    // Destroy old
    for(const k in charts){ charts[k].destroy(); }

    // Employee by dept
    const depts = EPMS.listDepartments();
    const empCounts = depts.map(d=> EPMS.listEmployees().filter(e=> e.departmentId===d.id).length);
    charts.empByDept = new Chart(ctx1, { type:'doughnut', data:{ labels: depts.map(d=>d.name), datasets:[{ data: empCounts, backgroundColor: ['#60a5fa','#f472b6','#34d399','#fbbf24','#a78bfa','#f87171'] }] }, options:{ plugins:{ legend:{ labels:{ color:'#e5e7eb' } } } } });

    // Proposals by status
    const statuses = ['Submitted','Under Review','Approved','Rejected'];
    const statusCounts = statuses.map(s=> EPMS.listProjects().filter(p=> p.status===s).length);
    charts.proposals = new Chart(ctx2, { type:'bar', data:{ labels: statuses, datasets:[{ label:'Proposals', data: statusCounts, backgroundColor:'#60a5fa' }] }, options:{ scales:{ x:{ ticks:{ color:'#e5e7eb' } }, y:{ ticks:{ color:'#e5e7eb' } } }, plugins:{ legend:{ labels:{ color:'#e5e7eb' } } } } });

    // Invoices monthly by status (current year)
    const months = Array.from({length:12}, (_,i)=> dayjs().month(i).format('MMM'));
    const invs = EPMS.listInvoices();
    function monthIndex(dateStr){ return dayjs(dateStr).month(); }
    const statusesInv = ['Pending','Paid','Overdue'];
    const datasets = statusesInv.map((st, idx)=>({ label: st, data: Array(12).fill(0), backgroundColor: ['#34d399','#60a5fa','#f87171'][idx] }));
    for(const inv of invs){ const m = monthIndex(inv.dueDate); const di = statusesInv.indexOf(inv.status); if(m>=0 && di>=0) datasets[di].data[m] += 1; }
    charts.invoices = new Chart(ctx3, { type:'bar', data:{ labels: months, datasets }, options:{ scales:{ x:{ ticks:{ color:'#e5e7eb' } }, y:{ ticks:{ color:'#e5e7eb' } } }, plugins:{ legend:{ labels:{ color:'#e5e7eb' } } } } });

    // Leaves by type/status
    const leaveTypes = ['Casual','Sick','Earned','Unpaid'];
    const leaveData = leaveTypes.map(t=> EPMS.listLeaves().filter(l=> l.type===t).length);
    charts.leaves = new Chart(ctx4, { type:'pie', data:{ labels: leaveTypes, datasets:[{ data: leaveData, backgroundColor: ['#60a5fa','#f472b6','#34d399','#fbbf24'] }] }, options:{ plugins:{ legend:{ labels:{ color:'#e5e7eb' } } } } });
  }

  // Dashboard widget: employees leave overview
  function refreshLeaveWidget(){
    const tbody = document.querySelector('#leaveWidgetTable tbody'); tbody.innerHTML='';
    const search = document.getElementById('leaveSearch').value.toLowerCase();
    const dept = document.getElementById('leaveDeptFilter').value;
    const monthStart = dayjs().startOf('month');
    const monthEnd = dayjs().endOf('month');

    for(const e of EPMS.listEmployees().filter(e=> !dept || e.departmentId===dept).filter(e=> e.name.toLowerCase().includes(search))){
      const appliedThisMonth = EPMS.listLeaves().filter(l=> l.employeeId===e.id).filter(l=> dayjs(l.startDate).isBefore(monthEnd) && dayjs(l.endDate).isAfter(monthStart)).length;
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${e.name}</td>
        <td>${EPMS.getDepartmentName(e.departmentId)}</td>
        <td>${e.leaveBalance}</td>
        <td>${appliedThisMonth}</td>
        <td><button class="secondary" data-widget-leave="${e.id}">Request</button></td>
      `;
      tbody.appendChild(tr);
    }
  }
  document.getElementById('leaveSearch').addEventListener('input', refreshLeaveWidget);
  document.getElementById('leaveDeptFilter').addEventListener('change', refreshLeaveWidget);
  document.getElementById('newLeaveBtn').addEventListener('click', ()=>{
    // jump to Leaves section
    document.querySelector('.app-nav button[data-section="leaves"]').click();
  });
  document.getElementById('leaveWidgetTable').addEventListener('click', (e)=>{
    const id = e.target.getAttribute('data-widget-leave'); if(!id) return;
    document.querySelector('.app-nav button[data-section="leaves"]').click();
    document.getElementById('leaveEmployeeSelect').value = id;
  });

  // Reports: bind PDF buttons click by delegation as well
  document.getElementById('reportInvTable').addEventListener('click', (e)=>{
    const id = e.target.getAttribute('data-pdf'); if(!id) return;
    const inv = EPMS.state().invoices.find(x=>x.id===id);
    const project = EPMS.state().projects.find(x=>x.id===inv.projectId);
    const html = EPMSTemplates.invoiceTemplateHTML(inv, project, 'EPMS Company');
    const printArea = document.getElementById('printArea'); printArea.innerHTML = html; html2pdf().from(printArea).set({ filename: `${inv.number}.pdf` }).save();
  });

  // Role-based view enforcement (basic)
  function applyRoleView(){
    const role = getCurrentRole();
    const userId = getCurrentUserId();

    // If Employee, set leave form employee to current user and disable changing
    const leaveEmpSel = document.getElementById('leaveEmployeeSelect');
    if(role==='Employee'){
      if(userId) leaveEmpSel.value = userId;
      leaveEmpSel.disabled = true;
    } else {
      leaveEmpSel.disabled = false;
    }

    // Additional restrictions (e.g., hide create forms for pure view roles) could be applied here
  }

  // Email simulation / integration
  function simulateEmail(subject, message){
    console.log('[Email Simulated]', subject, message);
  }

  // Initial render
  function renderAll(){
    populateLookups();
    refreshEmployees();
    refreshDepartments();
    refreshProjects();
    refreshInvoices();
    refreshLeaves();
    refreshReports();
    refreshLeaveWidget();
    // KPIs sync
    document.getElementById('kpiEmployees').textContent = EPMS.listEmployees().length;
    document.getElementById('kpiDepartments').textContent = EPMS.listDepartments().length;
    document.getElementById('kpiProposals').textContent = EPMS.listProjects().length;
    document.getElementById('kpiInvoices').textContent = EPMS.listInvoices().length;
    document.getElementById('kpiLeaves').textContent = EPMS.listLeaves().length;
  }

  // Seed minimal data if empty to help demo
  function seedIfEmpty(){
    if(EPMS.listDepartments().length===0){
      try{ EPMS.addDepartment({ name:'Engineering', headId:'', location:'HQ' }); }catch{}
      try{ EPMS.addDepartment({ name:'Finance', headId:'', location:'HQ' }); }catch{}
      try{ EPMS.addDepartment({ name:'HR', headId:'', location:'HQ' }); }catch{}
    }
    if(EPMS.listEmployees().length===0){
      try{ EPMS.addEmployee({ name:'Alice Johnson', email:'alice@example.com', contact:'1234567890', departmentId: EPMS.listDepartments()[0]?.id||'', joiningDate: dayjs().subtract(200,'day').format('YYYY-MM-DD'), managerId:'' }); }catch{}
      try{ EPMS.addEmployee({ name:'Bob Smith', email:'bob@example.com', contact:'9876543210', departmentId: EPMS.listDepartments()[1]?.id||'', joiningDate: dayjs().subtract(300,'day').format('YYYY-MM-DD'), managerId:'' }); }catch{}
    }
  }

  seedIfEmpty();
  populateUsers();
  renderAll();
  applyRoleView();
})();
