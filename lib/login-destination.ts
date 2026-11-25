export const BUSINESS_HOME = '/business';

export function salesReturnPath(value?:string|null):string {
  if (value?.startsWith('/business?') && !/[\r\n]/.test(value)) {
    const params = new URLSearchParams(value.slice('/business?'.length));
    const job = params.get('job');
    if (params.get('view') === 'projects' && job && /^[a-zA-Z0-9_-]{1,100}$/.test(job)) {
      const allowed = new URLSearchParams({ view: 'projects', job });
      const workspace = params.get('workspace');
      if (workspace && /^[a-zA-Z0-9:_-]{1,200}$/.test(workspace)) allowed.set('workspace', workspace);
      return '/business?' + allowed;
    }
  }
  return value&&/^\/(?:invoice|project|claim)\/[a-f0-9-]{72}$/.test(value)?value:BUSINESS_HOME;
}
