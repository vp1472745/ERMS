const SERVER_ORIGIN =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function formatDate(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(dateString) {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatPrice(amount, currency = 'INR') {
  if (amount === undefined || amount === null) return '-';
  return `${currency} ${Number(amount).toLocaleString('en-IN')}`;
}

export function getImageUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  return `${SERVER_ORIGIN}${url}`;
}

export function getNotificationPath(notification, role) {
  const isAdmin = role === 'admin';

  if (notification?.type === 'assignment') {
    if (isAdmin) return '/admin/assignments';
    return notification.referenceId
      ? `/member/research-entry?assignmentId=${notification.referenceId}`
      : '/member/assignments';
  }

  if (notification?.type === 'review') {
    return isAdmin ? '/admin/submissions' : '/member/submissions';
  }

  if (notification?.type === 'message') {
    return isAdmin ? '/admin/chat' : '/member/chat';
  }

  return isAdmin ? '/admin/dashboard' : '/member/notifications';
}

