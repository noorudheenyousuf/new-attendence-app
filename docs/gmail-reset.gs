// Sends the "Forgot password" codes from your own Gmail. Free: about 100 emails a day.
//
// 1. Open https://script.google.com with the Gmail that should send the codes, and choose New project.
// 2. Delete what is there, paste this whole file, and save.
// 3. Deploy > New deployment > type "Web app". Execute as: Me. Who has access: Anyone. Deploy, and allow access.
// 4. Copy the Web app URL and save it on the server as MAIL_SCRIPT_URL. Keep it private.
//
// It can only send a 6-digit code in the message below, whoever calls it.

function doPost(e) {
  var result;
  try {
    var data = JSON.parse(e.postData.contents);
    var to = String(data.to || '');
    var code = String(data.code || '');
    var appName = String(data.appName || 'School app').replace(/[\r\n<>]/g, ' ').slice(0, 60);
    if (!/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(to) || !/^\d{6}$/.test(code)) throw new Error('Wrong request');
    MailApp.sendEmail({
      to: to,
      name: appName,
      subject: code + ' is your password reset code',
      body: 'Your ' + appName + ' password reset code is ' + code + '.\n\n'
        + 'It works for 10 minutes. Do not share it with anyone.\n'
        + 'If you did not ask for this, ignore this email. Your password stays the same.'
    });
    result = { ok: true };
  } catch (error) {
    result = { ok: false, error: String(error.message || error) };
  }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}
