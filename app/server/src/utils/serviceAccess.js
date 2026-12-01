function canViewService(service, user, allowed) {
  if (user.role === 'owner') return true;
  if (service.is_private) return false;
  if (allowed != null) return allowed === 1;
  const title = (service.title || '').toLowerCase();
  const category = (service.category || '').toLowerCase();
  return ['jellyfin', 'jellyseerr', 'nextcloud', 'nas'].some(name => title.includes(name)) ||
    ['media', 'request', 'requests', 'nas'].includes(category);
}
module.exports = { canViewService };
