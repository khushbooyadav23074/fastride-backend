// backend/src/services/emailService.js
import nodemailer from 'nodemailer';
import config from '../config/config.js';

// Create a Nodemailer transporter using your email service credentials
const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port == 465, // true for 465, false for other ports
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

/**
 * Sends a general email.
 * @param {string} to - Recipient email address.
 * @param {string} subject - Email subject.
 * @param {string} text - Plain text body of the email.
 * @param {string} html - HTML body of the email.
 */
const sendEmail = async (to, subject, text, html) => {
  try {
    const mailOptions = {
      from: `"Your Company Name" <${config.email.user}>`, // Sender address
      to: to,
      subject: subject,
      text: text,
      html: html,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Email sent to ${to} with subject: "${subject}"`);
  } catch (error) {
    console.error(`Error sending email to ${to}:`, error.message);
    // In a real app, you might log this error to a monitoring system
  }
};

/**
 * Sends a booking confirmation email.
 * @param {string} userEmail - The email of the user who booked.
 * @param {string} bookingType - 'Ride' or 'Tour'.
 * @param {Object} bookingDetails - Details of the booking.
 */
const sendBookingConfirmationEmail = async (userEmail, bookingType, bookingDetails) => {
  const subject = `${bookingType} Booking Confirmation - Your Company Name`;
  const text = `Dear ${userEmail},\n\nYour ${bookingType} booking has been confirmed.\nDetails: ${JSON.stringify(bookingDetails, null, 2)}\n\nThank you for choosing us!`;
  const html = `
    <p>Dear ${userEmail},</p>
    <p>Your <strong>${bookingType}</strong> booking has been confirmed!</p>
    <p><strong>Booking Details:</strong></p>
    <ul>
      <li>Booking ID: ${bookingDetails._id}</li>
      <li>Type: ${bookingType}</li>
      ${bookingType === 'Ride' ? `
        <li>Pickup: ${bookingDetails.pickupLocation.address}</li>
        <li>Drop-off: ${bookingDetails.dropoffLocation.address}</li>
        <li>Fare: ${bookingDetails.fare}</li>
      ` : `
        <li>Package: ${bookingDetails.tourPackageName}</li>
        <li>Date: ${new Date(bookingDetails.tourDate).toLocaleDateString()}</li>
        <li>Passengers: ${bookingDetails.numberOfPassengers}</li>
        <li>Total Price: ${bookingDetails.totalPrice}</li>
      `}
      <li>Payment Status: ${bookingDetails.paymentStatus}</li>
    </ul>
    <p>Thank you for choosing <strong>Your Company Name</strong>!</p>
    <p>Best regards,<br>The Your Company Name Team</p>
  `;
  await sendEmail(userEmail, subject, text, html);
};

// /**
//  * Sends an email notification for a new driver application to admin.
//  * @param {string} adminEmail - Admin's email address.
//  * @param {Object} driverDetails - Details of the new driver applicant.
//  */
// const sendDriverApplicationEmail = async (adminEmail, driverDetails) => {
//   const subject = `New Driver Application Received: ${driverDetails.name}`;
//   const text = `A new driver application has been submitted.\nName: ${driverDetails.name}\nEmail: ${driverDetails.email}\nPhone: ${driverDetails.phone}\nLicense: ${driverDetails.licenseNumber}\nVehicle: ${driverDetails.vehicleModel} (${driverDetails.vehicleNumber})\n\nPlease review the application in the admin panel.`;
//   const html = `
//     <p>A new driver application has been submitted.</p>
//     <ul>
//       <li><strong>Name:</strong> ${driverDetails.name}</li>
//       <li><strong>Email:</strong> ${driverDetails.email}</li>
//       <li><strong>Phone:</strong> ${driverDetails.phone}</li>
//       <li><strong>License No.:</strong> ${driverDetails.licenseNumber}</li>
//       <li><strong>Vehicle:</strong> ${driverDetails.vehicleModel} (${driverDetails.vehicleNumber})</li>
//     </ul>
//     <p>Please review the application in the admin panel.</p>
//   `;
//   await sendEmail(adminEmail, subject, text, html);
// };


export {
  sendEmail,
  sendBookingConfirmationEmail,
  // sendDriverApplicationEmail, // Uncomment if you implement it
};