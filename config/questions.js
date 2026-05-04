// Define the script the bot will follow on the call.
// `intro` is spoken once at the start; the bot then asks each `question` in order.
// `outro` is spoken at the end before hanging up.

module.exports = {
  intro:
    "Hello! This is an automated voice assistant calling on behalf of our team. " +
    "I'm going to ask you a few short questions. Please answer each one clearly after the beep.",
  outro:
    "Thank you for your time. Your responses have been recorded. Goodbye.",
  questions: [
    "Could you please tell me your full name?",
    "What is the main reason for your call today?",
    "On a scale from one to ten, how satisfied are you with our service?",
    "Is there anything you would like us to improve?",
    "Would you like a follow-up from one of our team members?",
  ],
};
