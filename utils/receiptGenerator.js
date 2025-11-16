const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const moment = require('moment');
const { uploadToS3, isAwsConfigured } = require('../config/aws');

const generateReceipt = async (booking, event, user) => {
  return new Promise(async (resolve, reject) => {
    try {
      // Create a new PDF document
      const doc = new PDFDocument({ margin: 50 });
      
      // Buffer to store PDF data
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', async () => {
        try {
          const pdfData = Buffer.concat(buffers);
          
          // Create file object for S3 upload
          const file = {
            buffer: pdfData,
            originalname: `receipt-${booking.bookingId}.pdf`,
            mimetype: 'application/pdf'
          };
          
          // Upload to S3 when configured, otherwise fallback to a public placeholder PDF URL
          if (isAwsConfigured()) {
            const receiptUrl = await uploadToS3(file, 'receipts');
            resolve(receiptUrl);
          } else {
            // Fallback: a generic sample PDF URL so flows continue in development
            resolve('https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf');
          }
        } catch (uploadError) {
          reject(uploadError);
        }
      });

      // Header
      doc.fontSize(20)
         .fillColor('#2563eb')
         .text('EVENT BOOKING RECEIPT', 50, 50, { align: 'center' });

      // Company/App Info
      doc.fontSize(12)
         .fillColor('#000')
         .text('EventHub - Event Management System', 50, 100)
         .text('Email: support@eventhub.com', 50, 115)
         .text('Phone: +1 (555) 123-4567', 50, 130);

      // Receipt Details Box
      doc.rect(50, 160, 500, 120)
         .stroke('#e5e7eb');

      doc.fontSize(14)
         .fillColor('#1f2937')
         .text('Receipt Details', 60, 170);

      doc.fontSize(10)
         .text(`Receipt ID: ${booking.bookingId}`, 60, 195)
         .text(`Transaction ID: ${booking.transactionId || 'N/A'}`, 60, 210)
         .text(`Payment Date: ${moment(booking.confirmationDate || booking.createdAt).format('MMMM DD, YYYY')}`, 60, 225)
         .text(`Payment Method: ${booking.paymentMethod?.toUpperCase() || 'N/A'}`, 60, 240)
         .text(`Payment Status: ${booking.paymentStatus?.toUpperCase()}`, 60, 255);

      // Customer Information
      doc.fontSize(14)
         .fillColor('#1f2937')
         .text('Customer Information', 50, 310);

      doc.fontSize(10)
         .text(`Name: ${user.fullName}`, 50, 335)
         .text(`Email: ${user.email}`, 50, 350)
         .text(`Phone: ${user.phone}`, 50, 365);

      // Event Information
      doc.fontSize(14)
         .fillColor('#1f2937')
         .text('Event Information', 50, 400);

      doc.fontSize(10)
         .text(`Event: ${event.title}`, 50, 425)
         .text(`Date: ${moment(event.dateTime.start).format('MMMM DD, YYYY')}`, 50, 440)
         .text(`Time: ${moment(event.dateTime.start).format('h:mm A')} - ${moment(event.dateTime.end).format('h:mm A')}`, 50, 455)
         .text(`Venue: ${event.venue.name}`, 50, 470)
         .text(`Address: ${event.fullAddress}`, 50, 485);

      // Attendees Information
      if (booking.attendees && booking.attendees.length > 0) {
        doc.fontSize(14)
           .fillColor('#1f2937')
           .text('Attendees', 50, 520);

        let yPos = 545;
        booking.attendees.forEach((attendee, index) => {
          doc.fontSize(10)
             .text(`${index + 1}. ${attendee.firstName} ${attendee.lastName} (${attendee.email})`, 50, yPos);
          yPos += 15;
        });
      }

      // Payment Summary
      const summaryY = booking.attendees ? 600 + (booking.attendees.length * 15) : 580;
      
      doc.rect(50, summaryY, 500, 100)
         .stroke('#e5e7eb');

      doc.fontSize(14)
         .fillColor('#1f2937')
         .text('Payment Summary', 60, summaryY + 10);

      const subtotal = booking.totalAmount + booking.discountAmount;
      
      doc.fontSize(10)
         .text(`Subtotal:`, 60, summaryY + 35)
         .text(`$${subtotal.toFixed(2)}`, 450, summaryY + 35, { align: 'right' });

      if (booking.discountAmount > 0) {
        doc.text(`Discount:`, 60, summaryY + 50)
           .text(`-$${booking.discountAmount.toFixed(2)}`, 450, summaryY + 50, { align: 'right' });
      }

      doc.fontSize(12)
         .fillColor('#059669')
         .text(`Total Paid:`, 60, summaryY + 70)
         .text(`$${booking.totalAmount.toFixed(2)}`, 450, summaryY + 70, { align: 'right' });

      // QR Code placeholder (if available)
      if (booking.qrCode) {
        doc.fontSize(10)
           .fillColor('#6b7280')
           .text('QR Code for event check-in:', 50, summaryY + 120)
           .text(booking.qrCode, 50, summaryY + 135);
      }

      // Footer
      const footerY = summaryY + 160;
      doc.fontSize(8)
         .fillColor('#6b7280')
         .text('Thank you for your booking! Please present this receipt at the event venue.', 50, footerY, { align: 'center' })
         .text('For any queries, please contact our support team.', 50, footerY + 15, { align: 'center' })
         .text(`Generated on ${moment().format('MMMM DD, YYYY [at] h:mm A')}`, 50, footerY + 35, { align: 'center' });

      // Terms and Conditions
      doc.fontSize(7)
         .fillColor('#9ca3af')
         .text('Terms & Conditions: Tickets are non-refundable unless cancelled 24 hours before the event. Please check event details for any updates.', 50, footerY + 60, { 
           width: 500, 
           align: 'justify' 
         });

      // Finalize the PDF
      doc.end();

    } catch (error) {
      reject(error);
    }
  });
};

// Generate invoice for organizers
const generateInvoice = async (booking, event, user, organizer) => {
  return new Promise(async (resolve, reject) => {
    try {
      const doc = new PDFDocument({ margin: 50 });
      
      const buffers = [];
      doc.on('data', buffers.push.bind(buffers));
      doc.on('end', async () => {
        try {
          const pdfData = Buffer.concat(buffers);
          
          const file = {
            buffer: pdfData,
            originalname: `invoice-${booking.bookingId}.pdf`,
            mimetype: 'application/pdf'
          };
          
          const invoiceUrl = await uploadToS3(file, 'invoices');
          resolve(invoiceUrl);
        } catch (uploadError) {
          reject(uploadError);
        }
      });

      // Header
      doc.fontSize(20)
         .fillColor('#dc2626')
         .text('BOOKING INVOICE', 50, 50, { align: 'center' });

      // Invoice details
      doc.fontSize(12)
         .fillColor('#000')
         .text(`Invoice #: INV-${booking.bookingId}`, 50, 100)
         .text(`Date: ${moment().format('MMMM DD, YYYY')}`, 50, 115)
         .text(`Event: ${event.title}`, 50, 130);

      // Organizer info
      doc.fontSize(14)
         .text('Bill To:', 50, 170);
      
      doc.fontSize(10)
         .text(`${organizer.fullName}`, 50, 195)
         .text(`${organizer.email}`, 50, 210);

      // Customer info
      doc.fontSize(14)
         .text('Customer:', 300, 170);
      
      doc.fontSize(10)
         .text(`${user.fullName}`, 300, 195)
         .text(`${user.email}`, 300, 210);

      // Service details
      doc.fontSize(12)
         .text('Service Details:', 50, 260);

      const serviceY = 285;
      doc.rect(50, serviceY, 500, 60)
         .stroke();

      doc.fontSize(10)
         .text('Event Booking Fee', 60, serviceY + 15)
         .text(`${booking.attendees.length} attendee(s)`, 60, serviceY + 30)
         .text(`$${booking.totalAmount.toFixed(2)}`, 450, serviceY + 22, { align: 'right' });

      // Platform fee (example)
      const platformFee = booking.totalAmount * 0.05; // 5% platform fee
      doc.text('Platform Fee (5%)', 60, serviceY + 45)
         .text(`$${platformFee.toFixed(2)}`, 450, serviceY + 45, { align: 'right' });

      // Total
      doc.fontSize(12)
         .fillColor('#059669')
         .text('Total Amount:', 350, serviceY + 80)
         .text(`$${(booking.totalAmount + platformFee).toFixed(2)}`, 450, serviceY + 80, { align: 'right' });

      doc.end();

    } catch (error) {
      reject(error);
    }
  });
};

module.exports = {
  generateReceipt,
  generateInvoice
};
