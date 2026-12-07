// The learning flow: which steps a lesson has, in which order.
// A step is a name ('watch') or a name with options ({ step: 'findPicture', rounds: 3 }).
// Each name must be an activity in www/activities/ (see CLAUDE.md).
// A letter in content.js may override its flow with  flow: [ ... ]  or  flow: 'numbers'.
window.FLOW = {
  default: ['watch', 'traceLetter', 'meetWord', 'traceWord', { step: 'findPicture', rounds: 3 }],
  numbers: ['watch', 'traceLetter', 'countObjects'],
};
