import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  service: 'Gmail',
  auth: {
    user: 'your_email@gmail.com',
    pass: 'your_app_password', // Use App Password or OAuth
  },
});

export default async function sendEmail(to, subject, text) {
  await transporter.sendMail({
    from: '"Your App" <your_email@gmail.com>',
    to,
    subject,
    text,
  });
}
