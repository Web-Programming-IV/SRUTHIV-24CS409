export const isValidEmail = (email) => /^\S+@\S+\.\S+$/.test((email || '').trim());

export const isValidPhone = (phone) => /^[0-9+\-\s()]{7,20}$/.test((phone || '').trim());

export const validateLoginForm = ({ identifier, password }) => {
  const errors = {};
  if (!identifier?.trim()) errors.identifier = 'Email or username is required';
  if (!password) errors.password = 'Password is required';
  return errors;
};

export const validateStudentForm = (form, isEdit = false) => {
  const errors = {};
  if (!form.name?.trim() || form.name.trim().length < 2) errors.name = 'Full name is required (min 2 chars)';
  if (!isEdit) {
    if (!isValidEmail(form.email)) errors.email = 'Valid email address is required';
    if (!form.username?.trim() || form.username.trim().length < 3) errors.username = 'Username min 3 chars';
    if (!form.password || form.password.length < 6) errors.password = 'Password min 6 chars';
  }
  if (!isValidPhone(form.phone)) errors.phone = 'Valid phone number is required';
  if (!form.rollNumber?.trim()) errors.rollNumber = 'Roll number is required';
  if (!form.department?.trim()) errors.department = 'Department is required';
  return errors;
};

export const validateDriverForm = (form, isEdit = false) => {
  const errors = {};
  if (!form.name?.trim() || form.name.trim().length < 2) errors.name = 'Driver name is required';
  if (!isEdit) {
    if (!isValidEmail(form.email)) errors.email = 'Valid email address is required';
    if (!form.username?.trim() || form.username.trim().length < 3) errors.username = 'Username min 3 chars';
    if (!form.password || form.password.length < 6) errors.password = 'Password min 6 chars';
  }
  if (!isValidPhone(form.phone)) errors.phone = 'Valid phone number is required';
  if (!form.employeeId?.trim()) errors.employeeId = 'Employee ID is required';
  if (!form.licenseNumber?.trim()) errors.licenseNumber = 'License number is required';
  return errors;
};

export const validateBusForm = (form) => {
  const errors = {};
  if (!form.busNumber?.trim()) errors.busNumber = 'Registration number is required';
  if (!form.busCode?.trim()) errors.busCode = 'Bus code is required';
  if (!form.model?.trim()) errors.model = 'Bus model is required';
  const cap = Number(form.capacity);
  if (!cap || cap < 5 || cap > 120) errors.capacity = 'Capacity must be between 5 and 120';
  return errors;
};

export const validateRouteForm = (form) => {
  const errors = {};
  if (!form.routeCode?.trim()) errors.routeCode = 'Route code is required';
  if (!form.routeName?.trim()) errors.routeName = 'Route name is required';
  if (!form.origin?.trim()) errors.origin = 'Origin is required';
  if (!form.destination?.trim()) errors.destination = 'Destination is required';
  return errors;
};

export const validateComplaintForm = (form) => {
  const errors = {};
  if (!form.subject?.trim() || form.subject.trim().length < 3) {
    errors.subject = 'Subject must be at least 3 characters';
  }
  if (!form.description?.trim() || form.description.trim().length < 10) {
    errors.description = 'Description must be at least 10 characters';
  }
  return errors;
};

export const validateBreakdownForm = (form) => {
  const errors = {};
  if (!form.description?.trim() || form.description.trim().length < 5) {
    errors.description = 'Breakdown description must be at least 5 characters';
  }
  return errors;
};
