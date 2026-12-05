// Generates deskflow.postman_collection.json (run: node postman/build-collection.mjs)
import fs from 'node:fs';

const items = [];
let folder;
const group = (name) => { folder = { name, item: [] }; items.push(folder); };

function req(name, method, path, { auth, body, status, tests = [] } = {}) {
  const header = [];
  if (auth) header.push({ key: 'Authorization', value: `Bearer {{${auth}}}` });
  if (body) header.push({ key: 'Content-Type', value: 'application/json' });
  const exec = [`pm.test('status is ${status}', () => pm.response.to.have.status(${status}));`];
  if (status >= 400) {
    exec.push("pm.test('uses the consistent error format', () => { const e = pm.response.json().error; pm.expect(e).to.have.property('code'); pm.expect(e).to.have.property('message'); });");
  }
  folder.item.push({
    name,
    request: { method, header, url: `{{baseUrl}}${path}`, ...(body && { body: { mode: 'raw', raw: JSON.stringify(body) } }) },
    event: [{ listen: 'test', script: { type: 'text/javascript', exec: [...exec, ...tests] } }],
  });
}

const data = 'const d = pm.response.json().data;';
const t = (name, code) => `pm.test('${name}', () => { ${code} });`;
const save = (variable, expression) => `pm.collectionVariables.set('${variable}', ${expression});`;
const login = (who, variable, extra = []) =>
  req(`Login ${who}`, 'POST', '/api/v1/auth/login', {
    body: { email: who, password: 'Password123!' }, status: 200,
    tests: [data, t('returns tokens', 'pm.expect(d.accessToken).to.be.a("string"); pm.expect(d.refreshToken).to.be.a("string");'), save(variable, 'd.accessToken'), ...extra],
  });

group('Public');
req('Pricing plans', 'GET', '/api/v1/plans', { status: 200, tests: [data, t('has Free, Pro, Enterprise', 'pm.expect(d.map(p => p.name)).to.eql(["Free","Pro","Enterprise"]);')] });

group('Auth');
req('Register company and admin', 'POST', '/api/v1/auth/register', {
  body: { company: 'Initech {{$timestamp}}', name: 'Peter Admin', email: 'peter{{$timestamp}}@initech.test', password: 'Password123!' }, status: 201,
  tests: [data, t('first user is admin', 'pm.expect(d.user.role).to.eql("admin");'), save('newToken', 'd.accessToken')],
});
req('Register validation error', 'POST', '/api/v1/auth/register', { body: { company: 'x' }, status: 400, tests: [t('lists field errors', 'pm.expect(pm.response.json().error.details.length).to.be.above(0);')] });
req('Wrong password', 'POST', '/api/v1/auth/login', { body: { email: 'agent@acme.test', password: 'nope-nope' }, status: 401 });
login('admin@acme.test', 'adminToken', [save('adminId', 'd.user.id')]);
login('agent@acme.test', 'agentToken');
login('customer@acme.test', 'customerToken', [save('refreshToken', 'd.refreshToken'), save('customerId', 'd.user.id')]);
login('admin@globex.test', 'globexToken');
req('Refresh rotates the token', 'POST', '/api/v1/auth/refresh', { body: { refreshToken: '{{refreshToken}}' }, status: 200, tests: [data, t('new refresh token', 'pm.expect(d.refreshToken).to.not.eql(pm.collectionVariables.get("refreshToken"));'), save('refreshToken', 'd.refreshToken'), save('customerToken', 'd.accessToken')] });
req('Logout', 'POST', '/api/v1/auth/logout', { body: { refreshToken: '{{refreshToken}}' }, status: 204 });
req('Refresh after logout fails', 'POST', '/api/v1/auth/refresh', { body: { refreshToken: '{{refreshToken}}' }, status: 401 });

group('Tickets');
req('No token', 'GET', '/api/v1/tickets', { status: 401 });
req('Customer creates ticket', 'POST', '/api/v1/tickets', { auth: 'customerToken', body: { title: 'Newman printer problem', description: 'The office printer does not print.', priority: 'high' }, status: 201, tests: [data, t('starts open', 'pm.expect(d.status).to.eql("open");'), save('ticketId', 'd.id')] });
req('Create validation error', 'POST', '/api/v1/tickets', { auth: 'customerToken', body: { title: 'x' }, status: 400 });
req('List with filters, search and pagination', 'GET', '/api/v1/tickets?status=open&priority=high&search=Newman&page=1&limit=5', { auth: 'agentToken', status: 200, tests: [data, t('filter works', 'pm.expect(d.length).to.be.above(0); d.forEach(x => { pm.expect(x.status).to.eql("open"); pm.expect(x.priority).to.eql("high"); });'), t('has pagination meta', 'pm.expect(pm.response.json().meta.limit).to.eql(5);')] });
req('Customer sees only own tickets', 'GET', '/api/v1/tickets?limit=50', { auth: 'customerToken', status: 200, tests: [data, t('all owned', 'd.forEach(x => pm.expect(x.createdBy).to.eql(Number(pm.collectionVariables.get("customerId"))));')] });
req('Get ticket', 'GET', '/api/v1/tickets/{{ticketId}}', { auth: 'customerToken', status: 200, tests: [data, t('includes comments', 'pm.expect(d.comments).to.be.an("array");')] });
req('Other tenant cannot read ticket', 'GET', '/api/v1/tickets/{{ticketId}}', { auth: 'globexToken', status: 404 });
req('Other tenant cannot change ticket', 'PATCH', '/api/v1/tickets/{{ticketId}}', { auth: 'globexToken', body: { status: 'in_progress' }, status: 404 });
req('Customer cannot change status', 'PATCH', '/api/v1/tickets/{{ticketId}}', { auth: 'customerToken', body: { status: 'in_progress' }, status: 403 });
req('Invalid transition returns 409', 'PATCH', '/api/v1/tickets/{{ticketId}}', { auth: 'agentToken', body: { status: 'closed' }, status: 409, tests: [t('code', 'pm.expect(pm.response.json().error.code).to.eql("INVALID_TRANSITION");')] });
for (const s of ['in_progress', 'resolved', 'closed']) {
  req(`Transition to ${s}`, 'PATCH', '/api/v1/tickets/{{ticketId}}', { auth: 'agentToken', body: { status: s }, status: 200, tests: [data, t('status saved', `pm.expect(d.status).to.eql("${s}");`)] });
}
req('Add comment', 'POST', '/api/v1/tickets/{{ticketId}}/comments', { auth: 'agentToken', body: { body: 'Fixed by restarting the spooler.' }, status: 201, tests: [data, t('author role', 'pm.expect(d.authorRole).to.eql("agent");')] });
req('Unknown ticket', 'GET', '/api/v1/tickets/999999', { auth: 'agentToken', status: 404 });

group('Stats and users');
req('Stats', 'GET', '/api/v1/stats', { auth: 'agentToken', status: 200, tests: [data, t('counts add up', 'pm.expect(d.open + d.in_progress + d.resolved + d.closed).to.eql(d.total);')] });
req('New tenant has no tickets', 'GET', '/api/v1/stats', { auth: 'newToken', status: 200, tests: [data, t('tenant isolated', 'pm.expect(d.total).to.eql(0);')] });
req('Admin lists users', 'GET', '/api/v1/users', { auth: 'adminToken', status: 200, tests: [data, t('only own tenant', 'd.forEach(u => pm.expect(u.email).to.include("@acme.test"));'), save('agentId', 'd.find(u => u.email === "agent@acme.test").id')] });
req('Agent cannot list users', 'GET', '/api/v1/users', { auth: 'agentToken', status: 403 });
req('Admin changes role', 'PATCH', '/api/v1/users/{{agentId}}/role', { auth: 'adminToken', body: { role: 'agent' }, status: 200, tests: [data, t('role saved', 'pm.expect(d.role).to.eql("agent");')] });
req('Admin cannot change own role', 'PATCH', '/api/v1/users/{{adminId}}/role', { auth: 'adminToken', body: { role: 'agent' }, status: 409 });
req('Other tenant cannot change role', 'PATCH', '/api/v1/users/{{agentId}}/role', { auth: 'globexToken', body: { role: 'admin' }, status: 404 });

const collection = {
  info: { name: 'DeskFlow API', schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: [{ key: 'baseUrl', value: 'http://localhost:4000' }],
  item: items,
};
fs.writeFileSync(new URL('./deskflow.postman_collection.json', import.meta.url), JSON.stringify(collection, null, 2) + '\n');
