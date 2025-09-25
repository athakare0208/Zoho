// Templates for printable documents
(function(){
  function invoiceTemplateHTML(inv, project, deptName){
    const dateStr = dayjs().format('YYYY-MM-DD');
    return `
      <div style="font-family: Inter, Arial, sans-serif; color:#111; width:800px; margin:0 auto;">
        <div style="display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #0ea5e9; padding-bottom:8px;">
          <div>
            <div style="font-size:22px; font-weight:700;">INVOICE</div>
            <div style="color:#6b7280;">${deptName||'EPMS Company'}</div>
          </div>
          <div style="text-align:right; color:#6b7280;">Date: ${dateStr}<br/>No: ${inv.number}</div>
        </div>
        <div style="margin-top:16px;">
          <div><strong>Bill To:</strong> ${inv.clientName}</div>
          <div><strong>Project:</strong> ${project?project.name:''}</div>
        </div>
        <table style="width:100%; border-collapse: collapse; margin-top:16px;">
          <thead>
            <tr>
              <th style="text-align:left; border-bottom:1px solid #e5e7eb; padding:8px;">Description</th>
              <th style="text-align:right; border-bottom:1px solid #e5e7eb; padding:8px;">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style="padding:8px;">${project?project.name:'Project'} Services</td>
              <td style="padding:8px; text-align:right;">$${inv.amount.toFixed(2)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td style="padding:8px; text-align:right; font-weight:700;">Total</td>
              <td style="padding:8px; text-align:right; font-weight:700;">$${inv.amount.toFixed(2)}</td>
            </tr>
          </tfoot>
        </table>
        <div style="margin-top:24px; color:#6b7280; font-size:12px;">Due Date: ${inv.dueDate} | Status: ${inv.status}</div>
      </div>
    `;
  }

  window.EPMSTemplates = { invoiceTemplateHTML };
})();
