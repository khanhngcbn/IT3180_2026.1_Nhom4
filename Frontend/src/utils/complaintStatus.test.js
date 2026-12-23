import { nextComplaintStatus } from './complaintStatus';

test('each click moves a complaint one step, and a finished one is reopened', () => {
  expect(nextComplaintStatus('PENDING')).toBe('IN_PROGRESS');
  expect(nextComplaintStatus('IN_PROGRESS')).toBe('RESOLVED');
  expect(nextComplaintStatus('RESOLVED')).toBe('IN_PROGRESS');
  expect(nextComplaintStatus('REJECTED')).toBe('PENDING');
});
