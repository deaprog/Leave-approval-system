let currentUser = null;
const API_URL = '/api';

const loginButton = document.getElementById('login-button');
const userInfo = document.getElementById('user-info');
const employeeView = document.getElementById('employee-view');
const managerView = document.getElementById('manager-view');
const alertContainer = document.getElementById('alert-container');

const loginModal = new bootstrap.Modal(document.getElementById('loginModal'));
const newLeaveRequestModal = new bootstrap.Modal(document.getElementById('newLeaveRequestModal'));
const leaveActionModal = new bootstrap.Modal(document.getElementById('leaveActionModal'));

document.addEventListener('DOMContentLoaded', () => {
  const savedUser = localStorage.getItem('currentUser');
  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    updateUIForUser();
    
    if (currentUser.role === 'employee') {
      loadMyLeaveRequests();
    } else if (currentUser.role === 'manager') {
      loadPendingLeaveRequests();
    }
  }

  loginButton.addEventListener('click', () => {
    if (currentUser) {
      currentUser = null;
      localStorage.removeItem('currentUser');
      updateUIForUser();
    } else {
      loginModal.show();
    }
  });

  document.getElementById('login-submit').addEventListener('click', () => {
    const userId = document.getElementById('user-select').value;
    login(userId);
  });

  document.getElementById('new-leave-request-btn').addEventListener('click', () => {
    newLeaveRequestModal.show();
  });

  document.getElementById('submit-leave-request').addEventListener('click', submitLeaveRequest);

  document.getElementById('action').addEventListener('change', (e) => {
    const partialApprovalDates = document.getElementById('partial-approval-dates');
    if (e.target.value === 'partially-approve') {
      partialApprovalDates.classList.remove('d-none');
    } else {
      partialApprovalDates.classList.add('d-none');
    }
  });

  document.getElementById('submit-leave-action').addEventListener('click', submitLeaveAction);
});

async function login(userId) {
  try {
    let user;
    
    if (userId === 'emp1') {
      user = {
        id: 'emp1',
        name: 'Employee One',
        email: 'employee@gmail.com',
        role: 'employee',
        managerId: 'manager1'
      };
    } else if (userId === 'manager1') {
      user = {
        id: 'manager1',
        name: 'Manager One',
        email: 'admin@gmail.com',
        role: 'manager'
      };
    }
    
    currentUser = user;
    localStorage.setItem('currentUser', JSON.stringify(user));
    
    loginModal.hide();
    updateUIForUser();
    
    if (user.role === 'employee') {
      loadMyLeaveRequests();
    } else if (user.role === 'manager') {
      loadPendingLeaveRequests();
    }
    
    showAlert('success', `Welcome, ${user.name}!`);
  } catch (error) {
    showAlert('danger', `Login failed: ${error.message}`);
  }
}

function updateUIForUser() {
  if (currentUser) {
    userInfo.textContent = `${currentUser.name} (${currentUser.role})`;
    loginButton.textContent = 'Logout';
    
    if (currentUser.role === 'employee') {
      employeeView.classList.remove('d-none');
      managerView.classList.add('d-none');
    } else if (currentUser.role === 'manager') {
      employeeView.classList.add('d-none');
      managerView.classList.remove('d-none');
    }
  } else {
    userInfo.textContent = 'Not logged in';
    loginButton.textContent = 'Login';
    employeeView.classList.add('d-none');
    managerView.classList.add('d-none');
  }
}

async function loadMyLeaveRequests() {
  try {
    const response = await fetch(`${API_URL}/leave-requests/me`, {
      headers: {
        'x-user-id': currentUser.id
      }
    });
    
    if (!response.ok) {
      throw new Error('Failed to load leave requests');
    }
    
    const data = await response.json();
    renderMyLeaveRequests(data.data || []);
  } catch (error) {
    showAlert('danger', `Error: ${error.message}`);
  }
}

function renderMyLeaveRequests(leaveRequests) {
  const tbody = document.getElementById('my-leave-requests');
  tbody.innerHTML = '';
  
  if (leaveRequests.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="6" class="text-center">No leave requests found</td>';
    tbody.appendChild(tr);
    return;
  }
  
  leaveRequests.forEach(request => {
    const tr = document.createElement('tr');
    
    const statusBadgeClass = {
      'pending': 'bg-warning text-dark',
      'approved': 'bg-success',
      'partially_approved': 'bg-info text-dark',
      'rejected': 'bg-danger'
    };
    
    tr.innerHTML = `
      <td>${formatDate(request.startDate)}</td>
      <td>${formatDate(request.endDate)}</td>
      <td>${request.reason}</td>
      <td><span class="badge ${statusBadgeClass[request.status] || 'bg-secondary'}">${formatStatus(request.status)}</span></td>
      <td>${request.remarks || '-'}</td>
      <td>
        <button class="btn btn-sm btn-outline-primary view-details" data-id="${request.id}">Details</button>
      </td>
    `;
    
    tbody.appendChild(tr);
  });
  
  document.querySelectorAll('.view-details').forEach(button => {
    button.addEventListener('click', () => {
      const requestId = button.getAttribute('data-id');
      viewLeaveRequestDetails(requestId);
    });
  });
}

async function viewLeaveRequestDetails(requestId) {
  try {
    const response = await fetch(`${API_URL}/leave-requests/${requestId}`, {
      headers: {
        'x-user-id': currentUser.id
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to load leave request details');
    }
    
    const data = await response.json();
    const leaveRequest = data.data;
    
    document.getElementById('detail-employee-id').textContent = leaveRequest.employeeId;
    document.getElementById('detail-start-date').textContent = leaveRequest.startDate;
    document.getElementById('detail-end-date').textContent = leaveRequest.endDate;
    document.getElementById('detail-reason').textContent = leaveRequest.reason;
    document.getElementById('detail-status').textContent = formatStatus(leaveRequest.status);
    document.getElementById('detail-remarks').textContent = leaveRequest.remarks || 'No remarks';
    
    const detailsModal = new bootstrap.Modal(document.getElementById('leaveRequestDetailsModal'));
    detailsModal.show();
  } catch (error) {
    console.error('Error viewing leave request details:', error);
    showAlert('danger', `Error: ${error.message}`);
  }
}

async function loadPendingLeaveRequests() {
  try {
    const response = await fetch(`${API_URL}/leave-requests/status/pending`, {
      headers: {
        'x-user-id': currentUser.id
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to load pending leave requests');
    }
    
    const data = await response.json();
    console.log('Pending leave requests:', data);
    renderPendingLeaveRequests(data.data || []);
  } catch (error) {
    console.error('Error loading pending leave requests:', error);
    showAlert('danger', `Error: ${error.message}`);
  }
}

function renderPendingLeaveRequests(leaveRequests) {
  const tbody = document.getElementById('pending-leave-requests');
  tbody.innerHTML = '';
  
  if (leaveRequests.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<td colspan="5" class="text-center">No pending leave requests</td>';
    tbody.appendChild(tr);
    return;
  }
  
  leaveRequests.forEach(request => {
    const tr = document.createElement('tr');
    
    tr.innerHTML = `
      <td>${request.employeeName || 'Employee'}</td>
      <td>${formatDate(request.startDate)}</td>
      <td>${formatDate(request.endDate)}</td>
      <td>${request.reason}</td>
      <td>
        <button class="btn btn-sm btn-primary process-request" data-id="${request.id}">Process</button>
      </td>
    `;
    
    tbody.appendChild(tr);
  });
  
  document.querySelectorAll('.process-request').forEach(button => {
    button.addEventListener('click', () => {
      const requestId = button.getAttribute('data-id');
      showLeaveActionModal(requestId);
    });
  });
}

async function submitLeaveRequest() {
  try {
    const startDate = document.getElementById('start-date').value;
    const endDate = document.getElementById('end-date').value;
    const reason = document.getElementById('reason').value;
    
    if (!startDate || !endDate || !reason) {
      showAlert('warning', 'Please fill in all fields');
      return;
    }
    
    const response = await fetch(`${API_URL}/leave-requests`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': currentUser.id
      },
      body: JSON.stringify({
        startDate,
        endDate,
        reason
      })
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to create leave request');
    }
    
    newLeaveRequestModal.hide();
    document.getElementById('leave-request-form').reset();
    
    showAlert('success', 'Leave request submitted successfully');
    loadMyLeaveRequests();
  } catch (error) {
    showAlert('danger', `Error: ${error.message}`);
  }
}

async function showLeaveActionModal(requestId) {
  try {
    const response = await fetch(`${API_URL}/leave-requests/${requestId}`, {
      headers: {
        'x-user-id': currentUser.id
      }
    });
    
    if (!response.ok) {
      throw new Error('Failed to load leave request details');
    }
    
    const data = await response.json();
    const leaveRequest = data.data;
    
    const leaveDetails = document.getElementById('leave-details');
    leaveDetails.innerHTML = `
      <div class="leave-details-item">
        <span class="leave-details-label">Employee:</span> ${leaveRequest.employeeName || 'Employee'}
      </div>
      <div class="leave-details-item">
        <span class="leave-details-label">Start Date:</span> ${formatDate(leaveRequest.startDate)}
      </div>
      <div class="leave-details-item">
        <span class="leave-details-label">End Date:</span> ${formatDate(leaveRequest.endDate)}
      </div>
      <div class="leave-details-item">
        <span class="leave-details-label">Reason:</span> ${leaveRequest.reason}
      </div>
    `;
    
    document.getElementById('approved-start-date').value = leaveRequest.startDate;
    document.getElementById('approved-end-date').value = leaveRequest.endDate;
    
    document.getElementById('submit-leave-action').setAttribute('data-id', requestId);
    
    leaveActionModal.show();
  } catch (error) {
    showAlert('danger', `Error: ${error.message}`);
  }
}

async function submitLeaveAction() {
  try {
    const requestId = document.getElementById('submit-leave-action').getAttribute('data-id');
    const action = document.getElementById('action').value;
    const remarks = document.getElementById('remarks').value;
    
    if (!remarks) {
      showAlert('warning', 'Please provide remarks');
      return;
    }
    
    let endpoint = '';
    let requestBody = { remarks };
    
    if (action === 'approve') {
      endpoint = `${API_URL}/leave-requests/${requestId}/approve`;
    } else if (action === 'partially-approve') {
      endpoint = `${API_URL}/leave-requests/${requestId}/partially-approve`;
      const approvedStartDate = document.getElementById('approved-start-date').value;
      const approvedEndDate = document.getElementById('approved-end-date').value;
      
      if (!approvedStartDate || !approvedEndDate) {
        showAlert('warning', 'Please provide approved dates');
        return;
      }
      
      requestBody = {
        ...requestBody,
        approvedStartDate,
        approvedEndDate
      };
    } else if (action === 'reject') {
      endpoint = `${API_URL}/leave-requests/${requestId}/reject`;
    }
    
    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': currentUser.id
      },
      body: JSON.stringify(requestBody)
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || 'Failed to process leave request');
    }
    
    leaveActionModal.hide();
    document.getElementById('leave-action-form').reset();
    
    showAlert('success', 'Leave request processed successfully');
    loadPendingLeaveRequests();
  } catch (error) {
    showAlert('danger', `Error: ${error.message}`);
  }
}

function formatStatus(status) {
  switch (status) {
    case 'pending':
      return 'Pending';
    case 'approved':
      return 'Approved';
    case 'partially_approved':
      return 'Partially Approved';
    case 'rejected':
      return 'Rejected';
    default:
      return status.charAt(0).toUpperCase() + status.slice(1).replace(/_/g, ' ');
  }
}

function showAlert(type, message) {
  const alertDiv = document.createElement('div');
  alertDiv.className = `alert alert-${type} alert-dismissible fade show`;
  alertDiv.innerHTML = `
    ${message}
    <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
  `;
  
  alertContainer.appendChild(alertDiv);
  
  setTimeout(() => {
    const bsAlert = new bootstrap.Alert(alertDiv);
    bsAlert.close();
  }, 5000);
}

function formatDate(dateString) {
  if (!dateString) return '-';
  const date = new Date(dateString);
  return date.toLocaleDateString();
}
