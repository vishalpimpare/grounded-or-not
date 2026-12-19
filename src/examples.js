const reference = 'Customers can request a refund within 30 days of purchase. ' +
  'Refunds are processed within 7 business days after approval.';

export const examples = [
  { name: 'Supported', reference, answer: 'Customers can request a refund within 30 days of purchase.' },
  { name: 'Unsupported', reference, answer: 'Customers can request a refund within 90 days.' },
  { name: 'Partially supported', reference, answer: 'Customers can request a refund within 30 days of purchase, and refunds are processed within 2 days.' }
];
