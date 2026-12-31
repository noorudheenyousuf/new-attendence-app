// ==========================================
// REGISTERLY - Comprehensive Internationalization (i18n) Engine
// Supported Languages: English ('en'), Malayalam ('ml')
// ==========================================

const APP_TRANSLATIONS = {
  en: {
    // App Brand & Navigation
    app_name: "REGISTERLY",
    app_tagline: "School Attendance & Management",
    nav_home: "Home",
    nav_attendance: "Attendance",
    nav_report: "Report",
    nav_profile: "Profile",

    // Header & Greeting
    good_morning: "Good Morning",
    good_afternoon: "Good Afternoon",
    good_evening: "Good Evening",
    notice_board_title: "Notice Board & Notifications",

    // Dashboard
    stat_students: "STUDENTS",
    stat_faculty: "FACULTY",
    stat_classes: "CLASSES",
    stat_subjects: "SUBJECTS",
    quick_actions: "Quick Actions",
    take_attendance_btn: "Take Attendance",
    view_reports_btn: "View Reports",
    timetable_btn: "Timetable",
    calendar_events_btn: "Events & Calendar",

    // Attendance View
    attendance_title: "Attendance Register",
    select_class: "Select Class",
    select_subject: "Select Subject",
    mark_all_present: "Mark All Present",
    mark_all_absent: "Mark All Absent",
    present: "Present",
    absent: "Absent",
    late: "Late",
    leave: "Leave",
    half_day: "Half Day",
    submit_attendance: "Save Attendance",

    // Profile & Account Settings
    profile_title: "Profile",
    account_settings: "Account Settings",
    edit_profile: "Edit Profile",
    edit_profile_sub: "Update your name, contact details & photo",
    change_password: "Change Password",
    change_password_sub: "Update your account login password",
    notification_settings: "Notification Settings",
    notification_settings_sub: "Configure schedule & alert triggers",
    language_settings: "Language",
    language_settings_sub: "Choose application display language",
    theme_settings: "Theme Settings",
    theme_settings_sub: "Toggle Light & Dark display mode",
    app_guide_title: "App Guide & Instructions",
    app_guide_sub: "Step-by-step tutorial on how to use Registerly",
    audit_trail: "Audit Trail",
    activity_log: "Activity Log",
    activity_log_sub: "Live audit trail & attendance history",
    all_logs: "All",
    my_actions: "My Actions",
    sign_out: "Sign Out",

    // Language Modal
    select_language: "Select Language",
    select_language_sub: "Choose application display language",
    lang_en: "English",
    lang_en_sub: "Default System Language",
    lang_ml: "മലയാളം (Malayalam)",
    lang_ml_sub: "പ്രാദേശിക ഭാഷ",
    lang_changed_toast: "Language changed to English",

    // Common Controls
    save: "Save",
    cancel: "Cancel",
    confirm: "Confirm",
    close: "Close",
    delete: "Delete",
    edit: "Edit",
    update: "Update",
    search: "Search...",
    total: "Total",
    loading: "Loading...",
    success: "Success",
    error: "Error",

    // Academic & Quick Tools
    quick_tools: "Quick Tools",
    timetable: "Timetable",
    my_schedule: "My Schedule",
    messages: "Messages",
    teacher_notice: "Teacher Notice",
    print_reports: "Print Reports",
    students_data: "Students & Data",
    profile_logs: "Profile Logs",
    my_activity_log: "My Activity Log",

    // Placeholders
    placeholder_select_class_subject: "Select Class & Subject",
    placeholder_att_desc: "Choose a class and subject from the filters above to load the student roster and take attendance.",
    placeholder_rep_desc: "Choose a class and subject from the filters above to generate full attendance analytics and sheets.",
    placeholder_choose_badge: "Choose class & subject above",

    // Student Photo & Download
    download_photo: "Download Photo",
    downloading_photo: "Downloading photo in full clarity...",
    photo_downloaded: "Photo downloaded successfully!",
    photo_download_failed: "Failed to download photo",
    enlarged_student_photo: "Enlarged Student Photo",
    tap_photo_to_enlarge: "(Tap photo to view large & download)",
    hd_clarity: "HD Original Clarity"
  },

  // Style: short, everyday app Malayalam. Keep one word per concept:
  // Present=ഹാജർ, Absent=ഹാജരില്ല, Leave=ലീവ്, Save=സേവ്, Delete=ഡിലീറ്റ്, Edit=തിരുത്തുക, Class Teacher=ക്ലാസ് ടീച്ചർ
  ml: {
    // App Brand & Navigation
    app_name: "REGISTERLY",
    app_tagline: "സ്കൂൾ ഹാജർ ആപ്പ്",
    nav_home: "ഹോം",
    nav_attendance: "ഹാജർ",
    nav_report: "റിപ്പോർട്ട്",
    nav_profile: "പ്രൊഫൈൽ",

    // Header & Greeting
    good_morning: "സുപ്രഭാതം",
    good_afternoon: "നമസ്കാരം",
    good_evening: "ശുഭസായാഹ്നം",
    notice_board_title: "അറിയിപ്പുകൾ",

    // Dashboard
    stat_students: "വിദ്യാർത്ഥികൾ",
    stat_faculty: "അധ്യാപകർ",
    stat_classes: "ക്ലാസുകൾ",
    stat_subjects: "വിഷയങ്ങൾ",
    quick_actions: "എളുപ്പവഴികൾ",
    take_attendance_btn: "ഹാജർ എടുക്കുക",
    view_reports_btn: "റിപ്പോർട്ട് കാണുക",
    timetable_btn: "ടൈംടേബിൾ",
    calendar_events_btn: "പരിപാടികൾ",

    // Attendance View
    attendance_title: "ഹാജർ",
    select_class: "ക്ലാസ് തിരഞ്ഞെടുക്കുക",
    select_subject: "വിഷയം തിരഞ്ഞെടുക്കുക",
    mark_all_present: "എല്ലാവരും ഹാജർ",
    mark_all_absent: "ആരും ഹാജരില്ല",
    present: "ഹാജർ",
    absent: "ഹാജരില്ല",
    late: "വൈകി",
    leave: "ലീവ്",
    half_day: "പകുതി ദിവസം",
    submit_attendance: "ഹാജർ സേവ് ചെയ്യുക",

    // Profile & Account Settings
    profile_title: "പ്രൊഫൈൽ",
    account_settings: "സെറ്റിംഗ്സ്",
    edit_profile: "പ്രൊഫൈൽ തിരുത്തുക",
    edit_profile_sub: "പേര്, ഫോൺ, ഫോട്ടോ",
    change_password: "പാസ്‌വേഡ് മാറ്റുക",
    change_password_sub: "ലോഗിൻ പാസ്‌വേഡ് പുതുക്കാം",
    notification_settings: "നോട്ടിഫിക്കേഷൻ",
    notification_settings_sub: "ക്ലാസ് ഓർമ്മപ്പെടുത്തലുകൾ",
    language_settings: "ഭാഷ",
    language_settings_sub: "മലയാളം / English",
    theme_settings: "തീം",
    theme_settings_sub: "ലൈറ്റ് / ഡാർക്ക് മോഡ്",
    app_guide_title: "ആപ്പ് ഗൈഡ്",
    app_guide_sub: "ആപ്പ് എങ്ങനെ ഉപയോഗിക്കാം",
    audit_trail: "പ്രവർത്തന ചരിത്രം",
    activity_log: "പ്രവർത്തന ചരിത്രം",
    activity_log_sub: "ആപ്പിൽ ചെയ്ത കാര്യങ്ങൾ",
    all_logs: "എല്ലാം",
    my_actions: "എന്റേത്",
    sign_out: "ലോഗൗട്ട്",

    // Language Modal
    select_language: "ഭാഷ",
    select_language_sub: "ഭാഷ തിരഞ്ഞെടുക്കുക",
    lang_en: "English",
    lang_en_sub: "ഇംഗ്ലീഷ്",
    lang_ml: "മലയാളം",
    lang_ml_sub: "Malayalam",
    lang_changed_toast: "ഭാഷ മലയാളമാക്കി",

    // Common Controls
    save: "സേവ് ചെയ്യുക",
    cancel: "വേണ്ട",
    confirm: "ഉറപ്പിക്കുക",
    close: "അടയ്ക്കുക",
    delete: "ഡിലീറ്റ്",
    edit: "തിരുത്തുക",
    update: "പുതുക്കുക",
    search: "തിരയുക...",
    total: "ആകെ",
    loading: "ലോഡ് ചെയ്യുന്നു...",
    success: "ശരിയായി",
    error: "പിശക്",

    // Academic & Quick Tools
    quick_tools: "എളുപ്പവഴികൾ",
    timetable: "ടൈംടേബിൾ",
    my_schedule: "ആഴ്ച ക്ലാസുകൾ",
    messages: "മെസേജ്",
    teacher_notice: "അധ്യാപകർക്ക്",
    print_reports: "പ്രിന്റ്",
    students_data: "റിപ്പോർട്ടുകൾ",
    profile_logs: "എടുത്ത ഹാജർ",
    my_activity_log: "പഴയ ഹാജർ",

    // Placeholders
    placeholder_select_class_subject: "ക്ലാസും വിഷയവും തിരഞ്ഞെടുക്കുക",
    placeholder_att_desc: "മുകളിൽ ക്ലാസും വിഷയവും തിരഞ്ഞെടുത്താൽ ഹാജർ എടുക്കാം.",
    placeholder_rep_desc: "മുകളിൽ ക്ലാസും വിഷയവും തിരഞ്ഞെടുത്താൽ റിപ്പോർട്ട് കാണാം.",
    placeholder_choose_badge: "മുകളിൽ തിരഞ്ഞെടുക്കുക",

    // Student Photo & Download
    download_photo: "ഫോട്ടോ ഡൗൺലോഡ്",
    downloading_photo: "ഫോട്ടോ ഡൗൺലോഡ് ചെയ്യുന്നു...",
    photo_downloaded: "ഫോട്ടോ ഡൗൺലോഡ് ആയി",
    photo_download_failed: "ഫോട്ടോ ഡൗൺലോഡ് ആയില്ല",
    enlarged_student_photo: "വിദ്യാർത്ഥിയുടെ ഫോട്ടോ",
    tap_photo_to_enlarge: "(വലുതായി കാണാൻ ഫോട്ടോയിൽ തൊടുക)",
    hd_clarity: "HD ഫോട്ടോ"
  }
};

// Exact English text -> Malayalam. A trailing "*", ":", "!", "." or "..." is handled by translatePhraseML().
const APP_PHRASES_ML = {
  // Student app
  "Student sign in": "കുട്ടികളുടെ ലോഗിൻ",
  "Teacher sign in": "അധ്യാപകരുടെ ലോഗിൻ",
  "Student page": "കുട്ടികളുടെ പേജ്",
  "Teacher page": "അധ്യാപകരുടെ പേജ്",
  "This is a teacher account. Please sign in on the teacher page.": "ഇത് അധ്യാപകരുടെ അക്കൗണ്ടാണ്. അധ്യാപകരുടെ പേജിൽ ലോഗിൻ ചെയ്യുക.",
  "This is a student account. Please sign in on the student page.": "ഇത് കുട്ടിയുടെ അക്കൗണ്ടാണ്. കുട്ടികളുടെ പേജിൽ ലോഗിൻ ചെയ്യുക.",
  "Wrong password entered 10 times. Please wait 15 minutes, or ask your school for a new password.": "10 തവണ പാസ്‌വേഡ് തെറ്റി. 15 മിനിറ്റ് കാത്തിരിക്കുക, അല്ലെങ്കിൽ സ്കൂളിൽ നിന്ന് പുതിയ പാസ്‌വേഡ് വാങ്ങുക.",
  "Too many wrong answers for this student today. Please ask your teacher for a Connect Code.": "ഇന്ന് പലതവണ തെറ്റി. അധ്യാപകരോട് കണക്ട് കോഡ് ചോദിക്കുക.",
  "Submitted": "അയച്ചു",
  "Verified": "പരിശോധിച്ചു",
  "ID Card": "ഐഡി കാർഡ്",
  "View and print": "കാണാം, പ്രിന്റ് ചെയ്യാം",
  "and teachers": "അധ്യാപകരും",
  "Events and announcements": "പരിപാടികളും അറിയിപ്പുകളും",
  "Good morning": "സുപ്രഭാതം",
  "Good afternoon": "നമസ്കാരം",
  "Good evening": "ശുഭസായാഹ്നം",
  "Overall": "ആകെ",
  "Attendance by subject": "വിഷയം തിരിച്ചുള്ള ഹാജർ",
  "No classes marked yet": "ഹാജർ എടുത്തു തുടങ്ങിയിട്ടില്ല",
  "No subjects in your class yet": "ക്ലാസിൽ വിഷയങ്ങൾ ചേർത്തിട്ടില്ല",
  "Nothing new right now": "ഇപ്പോൾ പുതിയതൊന്നുമില്ല",
  "Print ID card": "ഐഡി കാർഡ് പ്രിന്റ് ചെയ്യുക",
  "Student details": "വിദ്യാർത്ഥിയുടെ വിവരങ്ങൾ",
  "Roll number": "റോൾ നമ്പർ",
  "Admission number": "അഡ്മിഷൻ നമ്പർ",
  "Year of study": "പഠിക്കുന്ന വർഷം",
  "Post office": "പോസ്റ്റ്",
  "Change password": "പാസ്‌വേഡ് മാറ്റുക",
  "Sign out": "ലോഗൗട്ട്",
  "Sign out?": "ലോഗൗട്ട് ചെയ്യണോ?",
  "You can sign in again at any time.": "എപ്പോൾ വേണമെങ്കിലും വീണ്ടും ലോഗിൻ ചെയ്യാം.",
  "New password again *": "പുതിയ പാസ്‌വേഡ് ഒന്നുകൂടി *",
  "Type the new password again": "പുതിയ പാസ്‌വേഡ് വീണ്ടും ടൈപ്പ് ചെയ്യുക",
  "The two new passwords are not the same": "രണ്ട് പാസ്‌വേഡും ഒരുപോലെയല്ല",
  "Could not load. Check your internet and open this page again.": "കിട്ടിയില്ല. ഇന്റർനെറ്റ് നോക്കിയിട്ട് ഈ പേജ് വീണ്ടും തുറക്കുക.",
  "Could not load this month": "ഈ മാസത്തെ ഹാജർ കിട്ടിയില്ല",
  'List': 'ലിസ്റ്റ്',
  'Large icons': 'വലിയ ഐക്കണുകൾ',
  // Attendance, notices, events and messages pages
  "Notices": "അറിയിപ്പുകൾ",
  "All present": "എല്ലാവരും ഹാജർ",
  "All absent": "ആരും ഹാജരില്ല",
  "Mixed": "പലതരം",
  "Saved": "സേവ് ചെയ്തു",
  "Undo": "പഴയപടി",
  "On leave": "ലീവിലാണ്",
  "Everyone marked present": "എല്ലാവരെയും ഹാജരാക്കി",
  "Everyone marked absent": "എല്ലാവരെയും ഹാജരില്ലാത്തവരാക്കി",
  "This attendance is not saved yet": "ഈ ഹാജർ ഇതുവരെ സേവ് ചെയ്തിട്ടില്ല",
  "Choose a class and subject": "ക്ലാസും വിഷയവും തിരഞ്ഞെടുക്കുക",
  "Tap the two boxes at the top to see the students.": "കുട്ടികളെ കാണാൻ മുകളിലെ രണ്ട് ബോക്സിൽ തൊടുക.",
  "Add students from the Students page first.": "ആദ്യം Students പേജിൽ കുട്ടികളെ ചേർക്കുക.",
  "No students here": "ഇവിടെ കുട്ടികളില്ല",
  "Latest": "പുതിയത്",
  "Coming up": "വരാനിരിക്കുന്നവ",
  "All events": "എല്ലാ പരിപാടികളും",
  "More notices": "മറ്റ് അറിയിപ്പുകൾ",
  "Read": "വായിക്കുക",
  "Next event": "അടുത്ത പരിപാടി",
  "days to go": "ദിവസം ബാക്കി",
  "Later": "പിന്നീട്",
  "Date not set": "തീയതി തീരുമാനിച്ചിട്ടില്ല",
  "No events this month": "ഈ മാസം പരിപാടികളില്ല",
  "No notices yet": "അറിയിപ്പുകളില്ല",
  "No important notices": "പ്രധാന അറിയിപ്പുകളില്ല",
  "Notices from the office will appear here.": "ഓഫീസിൽ നിന്നുള്ള അറിയിപ്പുകൾ ഇവിടെ കാണാം.",
  "Could not load notices and events. Tap refresh to try again.": "അറിയിപ്പുകൾ ലഭിച്ചില്ല. വീണ്ടും ശ്രമിക്കാൻ റിഫ്രഷ് തൊടുക.",
  "Teachers board": "അധ്യാപകരുടെ ബോർഡ്",
  "Edit message": "മെസേജ് തിരുത്തുക",
  "All teachers can read this": "എല്ലാ അധ്യാപകർക്കും വായിക്കാം",
  "Search text, name or email": "വാക്ക്, പേര്, ഇമെയിൽ തിരയുക",
  "Write to all teachers": "എല്ലാ അധ്യാപകർക്കും എഴുതുക",
  "No messages yet": "മെസേജുകളില്ല",
  "Write the first message to all teachers below.": "ആദ്യത്തെ മെസേജ് താഴെ എഴുതുക.",
  "No messages match your search": "തിരഞ്ഞത് കണ്ടെത്തിയില്ല",
  "Edited": "തിരുത്തിയത്",
  "Seen by": "കണ്ടവർ:",
  "Loading": "ലോഡ് ചെയ്യുന്നു",
  "Loading…": "ലോഡ് ചെയ്യുന്നു…",

  // Navigation & Shell
  "Home": "ഹോം",
  "Attendance": "ഹാജർ",
  "Report": "റിപ്പോർട്ട്",
  "Profile": "പ്രൊഫൈൽ",
  "Navigation": "മെനു",
  "Management": "മാനേജ്മെന്റ്",
  "Admin Panel": "അഡ്മിൻ പാനൽ",
  "Admin": "അഡ്മിൻ",
  "Administrator": "അഡ്മിൻ",
  "Teacher": "ടീച്ചർ",
  "Guest": "അതിഥി",
  "Quick Add Student": "വിദ്യാർത്ഥിയെ ചേർക്കുക",
  "Loading application...": "ആപ്പ് തുറക്കുന്നു...",
  "Go to Profile": "പ്രൊഫൈൽ തുറക്കുക",
  "Notice Board & Notifications": "അറിയിപ്പുകൾ",
  "Search students, classes, subjects...": "വിദ്യാർത്ഥി, ക്ലാസ്, വിഷയം തിരയുക...",
  "One-Click PWA Install Button": "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
  "Download Photo": "ഫോട്ടോ ഡൗൺലോഡ്",
  "Downloading photo...": "ഫോട്ടോ ഡൗൺലോഡ് ചെയ്യുന്നു...",
  "(Tap photo to view large)": "(വലുതായി കാണാൻ ഫോട്ടോയിൽ തൊടുക)",
  "(Tap photo to view large & download)": "(വലുതായി കാണാൻ ഫോട്ടോയിൽ തൊടുക)",
  "Tap photo to view large & download": "വലുതായി കാണാൻ തൊടുക",
  "HD Original Clarity": "HD ഫോട്ടോ",
  "Enlarged Student Photo": "വിദ്യാർത്ഥിയുടെ ഫോട്ടോ",
  "Student Profile (Read-Only)": "വിദ്യാർത്ഥി പ്രൊഫൈൽ",

  // Dashboard
  "Academic Year": "അധ്യയന വർഷം",
  "TODAY": "ഇന്ന്",
  "Today": "ഇന്ന്",
  "Yesterday": "ഇന്നലെ",
  "Back to Today": "ഇന്നത്തേക്ക്",
  "Assalamu Alaikum,": "അസ്സലാമു അലൈക്കും,",
  "Good Morning": "സുപ്രഭാതം",
  "Good Afternoon": "നമസ്കാരം",
  "Good Evening": "ശുഭസായാഹ്നം",
  "Ustadh": "ഉസ്താദ്",
  "Ready for today's classes? Your teaching portal is live.": "ഇന്നത്തെ ക്ലാസുകൾ തുടങ്ങാം.",
  "Today's Status": "ഇന്നത്തെ ക്ലാസുകൾ",
  "Your live class & schedule status": "ഇപ്പോഴുള്ളതും അടുത്തതും",
  "Live Schedule": "ലൈവ്",
  "Live In": "ഇപ്പോൾ",
  "Live Now": "ഇപ്പോൾ",
  "Next Subject": "അടുത്തത്",
  "Checking schedule...": "നോക്കുന്നു...",
  "Checking upcoming...": "നോക്കുന്നു...",
  "Checking...": "നോക്കുന്നു...",
  "Today's Classes": "ആകെ ക്ലാസ്",
  "Marked Today": "എടുത്തവ",
  "Click to view today's schedule and attendance status": "ഇന്നത്തെ ക്ലാസുകൾ കാണുക",
  "Click to view today's marked attendance sessions": "ഇന്ന് എടുത്ത ഹാജർ കാണുക",
  "None": "ഇല്ല",
  "Done": "കഴിഞ്ഞു",
  "Slots": "ക്ലാസ്",
  "Mark": "ഹാജർ",
  "Marked": "എടുത്തു",
  "Not Marked": "എടുത്തില്ല",
  "No classes today": "ഇന്ന് ക്ലാസില്ല",
  "No active session": "ഇപ്പോൾ ക്ലാസില്ല",
  "All classes completed": "ഇനി ക്ലാസില്ല",
  "No upcoming classes": "ഇനി ക്ലാസില്ല",
  "Upcoming": "അടുത്തത്",
  "In session": "നടക്കുന്നു",
  "Today's Schedule": "ഇന്നത്തെ ക്ലാസുകൾ",
  "Scheduled classes for today:": "ഇന്നത്തെ ക്ലാസുകൾ:",
  "Loading today's schedule & attendance...": "ലോഡ് ചെയ്യുന്നു...",
  "Loading marked attendance sessions...": "ലോഡ് ചെയ്യുന്നു...",
  "No classes scheduled for today": "ഇന്ന് ക്ലാസില്ല",
  "Enjoy your free time or prepare for upcoming classes": "അടുത്ത ക്ലാസിന് തയ്യാറെടുക്കാം",
  "Could not load today's timetable.": "ടൈംടേബിൾ ലോഡ് ആയില്ല.",
  "No attendance marked yet today!": "ഇന്ന് ഹാജർ എടുത്തിട്ടില്ല",
  "Tap \"Today's Classes\" to check your schedule and start taking attendance.": "\"ആകെ ക്ലാസ്\" തുറന്ന് ഹാജർ എടുക്കാം.",
  "Snooze": "പിന്നീട്",
  "OK": "ശരി",
  "Later / OK": "പിന്നീട്",
  "Set Up Timetable": "ടൈംടേബിൾ ഉണ്ടാക്കുക",
  "Set Up Timetable Now": "ടൈംടേബിൾ ഉണ്ടാക്കുക",
  "No Timetable Set for Your Account": "ടൈംടേബിൾ ചേർത്തിട്ടില്ല",
  "Please set up your class timetable so you can receive your daily morning schedules and pre-class reminders.": "ടൈംടേബിൾ ചേർത്താൽ ദിവസവും ക്ലാസ് ഓർമ്മപ്പെടുത്തൽ കിട്ടും.",

  // Quick Attendance Card
  "Quick Attendance": "ഹാജർ എടുക്കാം",
  "Select class & subject to start session": "ക്ലാസും വിഷയവും നൽകുക",
  "Class": "ക്ലാസ്",
  "CLASS": "ക്ലാസ്",
  "Subject": "വിഷയം",
  "-- Select Class --": "ക്ലാസ് ഏത്?",
  "-- Select Subject --": "വിഷയം ഏത്?",
  "-- Select Class Teacher --": "ക്ലാസ് ടീച്ചറെ തിരഞ്ഞെടുക്കുക",
  "Select Class": "ക്ലാസ് തിരഞ്ഞെടുക്കുക",
  "Select Subject": "വിഷയം തിരഞ്ഞെടുക്കുക",
  "Select class...": "ക്ലാസ് തിരഞ്ഞെടുക്കുക",
  "Select subject...": "വിഷയം തിരഞ്ഞെടുക്കുക",
  "Select teacher...": "ടീച്ചറെ തിരഞ്ഞെടുക്കുക",
  "Select Teacher": "ടീച്ചറെ തിരഞ്ഞെടുക്കുക",
  "Select a student": "വിദ്യാർത്ഥിയെ തിരഞ്ഞെടുക്കുക",
  "Select a date": "തീയതി തിരഞ്ഞെടുക്കുക",
  "Select": "തിരഞ്ഞെടുക്കുക",
  "Start Attendance": "ഹാജർ തുടങ്ങുക",
  "General": "പൊതുവായി",
  "General (Class Teacher)": "പൊതുവായി (ക്ലാസ് ടീച്ചർ)",
  "No classes assigned to you": "നിങ്ങൾക്ക് ക്ലാസ് നൽകിയിട്ടില്ല",
  "No subjects assigned to you": "നിങ്ങൾക്ക് വിഷയം നൽകിയിട്ടില്ല",

  // Campus Overview & School Management
  "CAMPUS OVERVIEW": "സ്കൂൾ ഒറ്റനോട്ടത്തിൽ",
  "Live Sync • Today": "ഇന്ന്",
  "STUDENTS": "കുട്ടികൾ",
  "FACULTY": "അധ്യാപകർ",
  "CLASSES": "ക്ലാസുകൾ",
  "SUBJECTS": "വിഷയങ്ങൾ",
  "Total Students": "ആകെ വിദ്യാർത്ഥികൾ",
  "Total Teachers": "ആകെ അധ്യാപകർ",
  "Total Classes": "ആകെ ക്ലാസുകൾ",
  "Total Subjects": "ആകെ വിഷയങ്ങൾ",
  "100% Active": "സജീവം",
  "Active": "സജീവം",
  "School Management": "സ്കൂൾ മാനേജ്മെന്റ്",
  "Manage your school's resources": "ക്ലാസ്, വിഷയം, വിദ്യാർത്ഥികൾ",
  "Classes": "ക്ലാസുകൾ",
  "Add & organize classes": "ക്ലാസ് ചേർക്കാം",
  "Subjects": "വിഷയങ്ങൾ",
  "Curriculum & courses": "വിഷയം ചേർക്കാം",
  "Students": "വിദ്യാർത്ഥികൾ",
  "Roster & enrollment": "പേരും വിവരങ്ങളും",
  "Teachers": "അധ്യാപകർ",
  "Faculty & timetables": "അധ്യാപക വിവരങ്ങൾ",
  "Personal Workspace": "എന്റെ സ്വകാര്യ ഇടം",
  "Your private corner • Classes, Subjects & Students": "നിങ്ങൾക്ക് മാത്രം കാണാവുന്ന ക്ലാസുകൾ",
  "Your private corner": "നിങ്ങൾക്ക് മാത്രം",

  // Attendance Register View
  "Attendance Corner": "ഹാജർ",
  "Daily student attendance roster": "ദിവസേന",
  "Daily Roster": "ഇന്നത്തെ ഹാജർ",
  "Previous Day": "തലേന്ന്",
  "Next Day": "പിറ്റേന്ന്",
  "Click to pick a date": "തീയതി മാറ്റുക",
  "TOTAL": "ആകെ",
  "PRESENT": "ഹാജർ",
  "ABSENT": "ഹാജരില്ല",
  "LEAVE": "ലീവ്",
  "LATE": "വൈകി",
  "HALF DAY": "പകുതി ദിവസം",
  "Present": "ഹാജർ",
  "Absent": "ഹാജരില്ല",
  "Leave": "ലീവ്",
  "Students Roster": "വിദ്യാർത്ഥികൾ",
  "All Present": "എല്ലാവരും ഹാജർ",
  "All Absent": "ആരും ഹാജരില്ല",
  "Clear All": "മായ്ക്കുക",
  "Save Attendance": "ഹാജർ സേവ് ചെയ്യുക",
  "Update Attendance": "ഹാജർ പുതുക്കുക",
  "Delete recorded attendance": "ഈ ഹാജർ ഡിലീറ്റ് ചെയ്യുക",
  "Mark Leave": "ലീവ്",
  "Mark Present": "ഹാജർ",
  "Mark Absent": "ഹാജരില്ല",
  "Unsaved Attendance": "ഹാജർ സേവ് ചെയ്തിട്ടില്ല",
  "Delete Attendance Session": "ഹാജർ ഡിലീറ്റ് ചെയ്യുക",
  "Delete Record": "ഡിലീറ്റ് ചെയ്യുക",
  "You Didn't Assign a Class or Subject": "ക്ലാസോ വിഷയമോ നൽകിയിട്ടില്ല",
  "You have not been assigned any class or subject yet. Please assign a class or subject to your account before taking attendance.": "ഹാജർ എടുക്കാൻ ആദ്യം നിങ്ങളുടെ ക്ലാസോ വിഷയമോ ചേർക്കുക.",

  // Reports View
  "Class Report": "ക്ലാസ് റിപ്പോർട്ട്",
  "Attendance summaries & printable sheets": "ഹാജർ കണക്കും പ്രിന്റും",
  "Print Sheet": "പ്രിന്റ്",
  "Print": "പ്രിന്റ്",
  "Print Report": "റിപ്പോർട്ട് പ്രിന്റ്",
  "Class Attendance Sheet": "ക്ലാസ് ഹാജർ പട്ടിക",
  "Detailed session logs & status": "ഓരോരുത്തരുടെയും ഹാജർ",
  "Year": "വർഷം",
  "Month": "മാസം",
  "All Years": "എല്ലാ വർഷവും",
  "All Months": "എല്ലാ മാസവും",
  "Roll": "റോൾ",
  "Roll No": "റോൾ നമ്പർ",
  "Roll no.": "റോൾ നമ്പർ",
  "Roll No.": "റോൾ നമ്പർ",
  "Student Name": "പേര്",
  "Sessions": "ആകെ",
  "Percent": "ശതമാനം",
  "Status": "നില",
  "Action": "നടപടി",
  "Log": "വിവരം",
  "Class Avg": "ക്ലാസ് ശരാശരി",
  "Total Sessions": "ആകെ ക്ലാസ്",
  "Days Attended": "ഹാജരായ ദിവസം",
  "Attendance %": "ഹാജർ %",
  "Print Reports": "പ്രിന്റ്",
  "Students & Data": "റിപ്പോർട്ടും വിവരങ്ങളും",
  "Attendance Logs": "ഹാജർ വിവരം",
  "Close Logs": "അടയ്ക്കുക",
  "Loading logs...": "ലോഡ് ചെയ്യുന്നു...",
  "No attendance records found for this selection.": "ഹാജർ വിവരങ്ങളില്ല.",
  "No attendance sessions recorded yet.": "ഹാജർ എടുത്തിട്ടില്ല.",
  "No attendance sessions recorded for this selection.": "ഹാജർ എടുത്തിട്ടില്ല.",
  "Failed to load logs.": "ലോഡ് ആയില്ല.",

  // Classes
  "Add Class": "ക്ലാസ് ചേർക്കുക",
  "Edit Class": "ക്ലാസ് തിരുത്തുക",
  "Delete Class": "ക്ലാസ് ഡിലീറ്റ് ചെയ്യുക",
  "Class Name": "ക്ലാസിന്റെ പേര്",
  "Class Teacher": "ക്ലാസ് ടീച്ചർ",
  "CLASS TEACHER": "ക്ലാസ് ടീച്ചർ",
  "Save Class": "സേവ് ചെയ്യുക",
  "Save Changes": "സേവ് ചെയ്യുക",
  "Save changes": "സേവ് ചെയ്യുക",
  "Create a new class and optionally assign a class teacher": "ക്ലാസിന്റെ പേരും ടീച്ചറും നൽകുക",
  "Update class name or class teacher assignment": "പേരോ ടീച്ചറെയോ മാറ്റാം",
  "No Teacher Assigned": "ടീച്ചറെ നൽകിയിട്ടില്ല",
  "Not Assigned": "നൽകിയിട്ടില്ല",
  "None assigned": "നൽകിയിട്ടില്ല",
  "No classes added yet. Click \"Add Class\" above to create one.": "ക്ലാസുകളില്ല. മുകളിൽ \"ക്ലാസ് ചേർക്കുക\" അമർത്തുക.",
  "ASSIGNED SUBJECTS": "വിഷയങ്ങൾ",
  "Hold card or drag handle to reorder": "ക്രമം മാറ്റാൻ പിടിച്ച് നീക്കുക",

  // Subjects
  "Add Subject": "വിഷയം ചേർക്കുക",
  "+ Add Subject": "+ വിഷയം ചേർക്കുക",
  "Edit Subject": "വിഷയം തിരുത്തുക",
  "Delete Subject": "വിഷയം ഡിലീറ്റ് ചെയ്യുക",
  "Subject Name": "വിഷയത്തിന്റെ പേര്",
  "Subject Code": "വിഷയ കോഡ്",
  "Subject Teacher": "വിഷയം എടുക്കുന്ന ടീച്ചർ",
  "Assign to Class": "ഏത് ക്ലാസിന്",
  "— No class (optional) —": "ക്ലാസ് വേണ്ട",
  "— No class —": "ക്ലാസ് വേണ്ട",
  "Save Subject": "സേവ് ചെയ്യുക",
  "Configure subject details, teacher and class assignment": "പേര്, ടീച്ചർ, ക്ലാസ് നൽകുക",
  "Update subject name, code, teacher or assigned class": "പേര്, കോഡ്, ടീച്ചർ, ക്ലാസ് മാറ്റാം",
  "All Subjects": "എല്ലാ വിഷയവും",
  "All Subjects (Consolidated)": "എല്ലാ വിഷയവും",
  "No subjects assigned": "വിഷയം ചേർത്തിട്ടില്ല",
  "No subjects assigned yet": "വിഷയം നൽകിയിട്ടില്ല",
  "No subjects assigned yet.": "വിഷയം നൽകിയിട്ടില്ല.",
  "No classes assigned yet": "ക്ലാസ് നൽകിയിട്ടില്ല",
  "No subjects added yet.": "വിഷയങ്ങളില്ല.",
  "No subjects found.": "വിഷയം കണ്ടില്ല.",
  "GENERAL / UNASSIGNED": "ക്ലാസ് നൽകാത്തവ",
  "OTHER / UNASSIGNED": "ക്ലാസ് നൽകാത്തവ",

  // Students
  "Add Student": "വിദ്യാർത്ഥിയെ ചേർക്കുക",
  "Edit Student": "വിവരം തിരുത്തുക",
  "Delete Student": "വിദ്യാർത്ഥിയെ ഡിലീറ്റ് ചെയ്യുക",
  "Save Student": "സേവ് ചെയ്യുക",
  "Save & Add Next": "സേവ്, അടുത്തത്",
  "Student Directory": "വിദ്യാർത്ഥികൾ",
  "Search students...": "പേര് തിരയുക...",
  "No students found.": "ആരെയും കണ്ടില്ല.",
  "No students in this class": "ഈ ക്ലാസിൽ വിദ്യാർത്ഥികളില്ല",
  "All Classes": "എല്ലാ ക്ലാസും",
  "Roll: 1 → 9": "റോൾ: 1 → 9",
  "Roll: 9 → 1": "റോൾ: 9 → 1",
  "Name: A → Z": "പേര്: A → Z",
  "Name: Z → A": "പേര്: Z → A",
  "ID: 1 → 9": "ഐഡി: 1 → 9",
  "ID: 9 → 1": "ഐഡി: 9 → 1",
  "Sort Students": "ക്രമം",
  "Fill in student information across sections": "വിവരങ്ങൾ നൽകുക",
  "Update student information": "വിവരങ്ങൾ മാറ്റാം",
  "Added Now:": "ചേർത്തത്:",
  "Fast Mode: OFF": "ഫാസ്റ്റ് മോഡ്: ഓഫ്",
  "Fast Mode: ON": "ഫാസ്റ്റ് മോഡ്: ഓൺ",
  "Enroll Student": "വിദ്യാർത്ഥിയെ ചേർക്കുക",
  "Enroll": "ചേർക്കുക",
  "Enrolling...": "ചേർക്കുന്നു...",
  "Full Name": "പേര്",
  "Full name": "പേര്",
  "Roll Number": "റോൾ നമ്പർ",
  "Student ID": "ഐഡി",
  "Gender": "ആൺ / പെൺ",
  "Male": "ആൺ",
  "Female": "പെൺ",
  "Other": "മറ്റുള്ളവ",
  "Date of Birth": "ജനനത്തീയതി",
  "Age": "വയസ്സ്",
  "Blood Group": "രക്തഗ്രൂപ്പ്",
  "Phone Number": "ഫോൺ നമ്പർ",
  "Student Phone": "വിദ്യാർത്ഥിയുടെ ഫോൺ",
  "Student Phone Number": "വിദ്യാർത്ഥിയുടെ ഫോൺ",
  "Student Email": "വിദ്യാർത്ഥിയുടെ ഇമെയിൽ",
  "Student Email ID": "വിദ്യാർത്ഥിയുടെ ഇമെയിൽ",
  "Parent Phone": "രക്ഷിതാവിന്റെ ഫോൺ",
  "Parent Email": "രക്ഷിതാവിന്റെ ഇമെയിൽ",
  "Admission Date": "ചേർന്ന തീയതി",
  "Admission No": "അഡ്മിഷൻ നമ്പർ",
  "Admission No.": "അഡ്മിഷൻ നമ്പർ",
  "Admission Status": "അഡ്മിഷൻ",
  "Confirmed": "ഉറപ്പായി",
  "Rank": "റാങ്ക്",
  "Stream": "സ്ട്രീം",
  "Degree Year": "ഡിഗ്രി വർഷം",
  "Year Joined": "ചേർന്ന വർഷം",
  "Previous College": "മുമ്പ് പഠിച്ച സ്ഥാപനം",
  "Prev College": "മുമ്പ് പഠിച്ച സ്ഥാപനം",
  "Previous Institution": "മുമ്പ് പഠിച്ച സ്ഥാപനം",
  "Full Address": "വിലാസം",
  "Full Address / House Name / Post": "വിലാസം / വീട്ടുപേര് / പോസ്റ്റ്",
  "Place": "സ്ഥലം",
  "District": "ജില്ല",
  "State": "സംസ്ഥാനം",
  "PIN Code": "പിൻകോഡ്",
  "Father": "പിതാവ്",
  "Mother": "മാതാവ്",
  "Father's Name": "പിതാവിന്റെ പേര്",
  "Mother's Name": "മാതാവിന്റെ പേര്",
  "Father's Number": "പിതാവിന്റെ ഫോൺ",
  "Mother's Number": "മാതാവിന്റെ ഫോൺ",
  "Mother's Mobile": "മാതാവിന്റെ ഫോൺ",
  "Father's Name & Mobile": "പിതാവിന്റെ പേരും ഫോണും",
  "Mother's Name & Mobile": "മാതാവിന്റെ പേരും ഫോണും",
  "Parent's Mobile (Primary)": "രക്ഷിതാവിന്റെ ഫോൺ",
  "Mobile": "മൊബൈൽ",
  "Guardian": "രക്ഷിതാവ്",
  "Guardian Name": "രക്ഷിതാവിന്റെ പേര്",
  "Guardian Number": "രക്ഷിതാവിന്റെ ഫോൺ",
  "Guardian Mobile": "രക്ഷിതാവിന്റെ ഫോൺ",
  "Guardian Occupation": "രക്ഷിതാവിന്റെ ജോലി",
  "Relationship to Student": "വിദ്യാർത്ഥിയുമായുള്ള ബന്ധം",
  "Basic": "പൊതുവിവരം",
  "Personal": "വ്യക്തിപരം",
  "Address": "വിലാസം",
  "Family": "കുടുംബം",
  "Academic": "പഠനം",
  "Remarks": "കുറിപ്പ്",
  "Basic information": "പൊതുവിവരങ്ങൾ",
  "Basic Information": "പൊതുവിവരങ്ങൾ",
  "Personal details": "വ്യക്തിവിവരങ്ങൾ",
  "Personal Details": "വ്യക്തിവിവരങ്ങൾ",
  "Personal Information": "വ്യക്തിവിവരങ്ങൾ",
  "Address details": "വിലാസം",
  "Address Details": "വിലാസം",
  "Residential Address": "വിലാസം",
  "Family details": "കുടുംബ വിവരങ്ങൾ",
  "Family Details": "കുടുംബ വിവരങ്ങൾ",
  "Family & Guardian Details": "കുടുംബ വിവരങ്ങൾ",
  "Family & Guardian Contacts": "കുടുംബ വിവരങ്ങൾ",
  "Academic status": "പഠന വിവരങ്ങൾ",
  "Academic Status": "പഠന വിവരങ്ങൾ",
  "Academic Details": "പഠന വിവരങ്ങൾ",
  "Academic Information": "പഠന വിവരങ്ങൾ",
  "Teachers' remarks": "അധ്യാപകരുടെ കുറിപ്പ്",
  "Add Initial Remark (Optional)": "കുറിപ്പ് ചേർക്കാം",
  "+ Add Remark": "+ കുറിപ്പ്",
  "Edit Remark": "കുറിപ്പ് തിരുത്തുക",
  "Delete Remark": "കുറിപ്പ് ഡിലീറ്റ് ചെയ്യുക",
  "Write a teacher remark...": "കുറിപ്പ് എഴുതുക...",
  "No teacher remarks added yet.": "കുറിപ്പുകളില്ല.",
  "Each remark shows the teacher's avatar, name, subject, date and note, newest first.": "പുതിയ കുറിപ്പുകൾ ആദ്യം കാണാം.",
  "Calculated automatically from the attendance report. Not editable.": "ഹാജറിൽ നിന്ന് തനിയെ കണക്കാക്കുന്നു.",
  "Auto-calculated from the attendance report": "ഹാജറിൽ നിന്ന് തനിയെ കണക്കാക്കുന്നു",
  "Student Photo": "ഫോട്ടോ",
  "Photo": "ഫോട്ടോ",
  "(Tap photo to upload / change)": "(മാറ്റാൻ ഫോട്ടോയിൽ തൊടുക)",
  "Choose Photo": "ഫോട്ടോ തിരഞ്ഞെടുക്കുക",
  "Change photo": "ഫോട്ടോ മാറ്റുക",
  "Change Photo": "ഫോട്ടോ മാറ്റുക",
  "Call": "വിളിക്കുക",
  "Close Details": "അടയ്ക്കുക",
  "Click to view student details": "വിവരങ്ങൾ കാണുക",
  "Click to view full student details": "വിവരങ്ങൾ കാണുക",
  "Click photo to view student profile": "പ്രൊഫൈൽ കാണുക",
  "Edit Student (All fields)": "വിവരം തിരുത്തുക",
  "Student Form Fill Link": "വിദ്യാർത്ഥി ഫോം ലിങ്ക്",
  "Copy Form Link": "ലിങ്ക് കോപ്പി",
  "Copy Link": "ലിങ്ക് കോപ്പി",
  "Generate Connect Code": "കണക്ട് കോഡ് ഉണ്ടാക്കുക",
  "Active Connect Code": "കണക്ട് കോഡ്",
  "Connected": "കണക്ട് ആയി",
  "Not Connected": "കണക്ട് ആയിട്ടില്ല",
  "Unlink Login": "ലോഗിൻ വേർപെടുത്തുക",
  "Reset Password": "പാസ്‌വേഡ് റീസെറ്റ്",
  "1st Year": "ഒന്നാം വർഷം",
  "2nd Year": "രണ്ടാം വർഷം",
  "3rd Year": "മൂന്നാം വർഷം",
  "4th Year": "നാലാം വർഷം",
  "5th Year": "അഞ്ചാം വർഷം",

  // Teachers
  "Add Teacher": "ടീച്ചറെ ചേർക്കുക",
  "Edit Teacher": "ടീച്ചറുടെ വിവരം തിരുത്തുക",
  "Delete Teacher": "ടീച്ചറെ ഡിലീറ്റ് ചെയ്യുക",
  "Remove Teacher": "ടീച്ചറെ നീക്കുക",
  "Save Teacher": "സേവ് ചെയ്യുക",
  "Teacher Name": "ടീച്ചറുടെ പേര്",
  "Teacher Full Name": "ടീച്ചറുടെ പേര്",
  "Teacher Photo": "ടീച്ചറുടെ ഫോട്ടോ",
  "Email Address": "ഇമെയിൽ",
  "Email Connected": "ഇമെയിൽ ചേർത്തു",
  "Google Linked": "Google കണക്ട് ആയി",
  "No Email": "ഇമെയിൽ ഇല്ല",
  "No Email Linked": "ഇമെയിൽ ഇല്ല",
  "No email linked": "ഇമെയിൽ ഇല്ല",
  "Update profile details, email & class/subject assignments": "വിവരം, ഇമെയിൽ, ക്ലാസ് മാറ്റാം",
  "Update profile, contact & assigned subjects": "വിവരം, ഫോൺ, വിഷയം മാറ്റാം",
  "Manage personal details & assigned subjects": "വിവരങ്ങളും വിഷയങ്ങളും",
  "Click photo to upload new image or change avatar.": "മാറ്റാൻ ഫോട്ടോയിൽ തൊടുക.",
  "Class Teacher Assignment": "ക്ലാസ് ടീച്ചർ",
  "Class Teacher Role": "ക്ലാസ് ടീച്ചർ",
  "— Not a Class Teacher —": "ക്ലാസ് ടീച്ചർ അല്ല",
  "Assign this teacher as the official Class Teacher of a class.": "ഏത് ക്ലാസിന്റെ ടീച്ചറാണെന്ന് തിരഞ്ഞെടുക്കുക.",
  "Assigned Teaching Details": "ക്ലാസും വിഷയവും",
  "Read-only": "മാറ്റാനാവില്ല",
  "Read Only": "കാണാൻ മാത്രം",
  "Admin Editable": "അഡ്മിന് മാറ്റാം",
  "Search teachers by name, email, class or subject...": "പേര്, ക്ലാസ്, വിഷയം തിരയുക...",
  "No teachers found. Click \"Add Teacher\" above to add your first teacher profile!": "അധ്യാപകരില്ല. മുകളിൽ \"ടീച്ചറെ ചേർക്കുക\" അമർത്തുക.",
  "Attendance Sessions History": "ഹാജർ ചരിത്രം",
  "Classes:": "ക്ലാസുകൾ:",
  "Subjects:": "വിഷയങ്ങൾ:",
  "Loading teacher logs...": "ലോഡ് ചെയ്യുന്നു...",
  "Fetching attendance sessions...": "ലോഡ് ചെയ്യുന്നു...",
  "View timetable": "ടൈംടേബിൾ കാണുക",
  "View teacher report & session logs": "ഹാജർ ചരിത്രം കാണുക",

  // Profile & Settings
  "Profile Photograph": "പ്രൊഫൈൽ ഫോട്ടോ",
  "Click to Edit Profile": "പ്രൊഫൈൽ തിരുത്തുക",
  "Account Active": "അക്കൗണ്ട് സജീവം",
  "Account Settings": "സെറ്റിംഗ്സ്",
  "Daily Tools": "ദിവസേന വേണ്ടവ",
  "New Registrations": "പുതിയ അപേക്ഷകൾ",
  "Outcomers": "പുതിയവർ",
  "Announcements": "അറിയിപ്പുകൾ",
  "Notices & Events": "അറിയിപ്പും പരിപാടിയും",
  "Reports & Logs": "റിപ്പോർട്ടും ചരിത്രവും",
  "Open Admin Panel": "അഡ്മിൻ പാനൽ തുറക്കുക",
  "Edit Profile": "പ്രൊഫൈൽ തിരുത്തുക",
  "Update your name, contact details & photo": "പേര്, ഫോൺ, ഫോട്ടോ",
  "Change Password": "പാസ്‌വേഡ് മാറ്റുക",
  "Update your account login password": "ലോഗിൻ പാസ്‌വേഡ് പുതുക്കാം",
  "Notification Settings": "നോട്ടിഫിക്കേഷൻ",
  "Configure schedule & alert triggers": "ക്ലാസ് ഓർമ്മപ്പെടുത്തലുകൾ",
  "Language": "ഭാഷ",
  "Language / ഭാഷ": "ഭാഷ",
  "Choose application display language": "ഭാഷ തിരഞ്ഞെടുക്കുക",
  "Theme Settings": "തീം",
  "Toggle Light & Dark display mode": "ലൈറ്റ് / ഡാർക്ക് മോഡ്",
  "Audit Trail": "പ്രവർത്തന ചരിത്രം",
  "Activity Log": "പ്രവർത്തന ചരിത്രം",
  "Live audit trail & attendance history": "ആപ്പിൽ ചെയ്ത കാര്യങ്ങൾ",
  "All": "എല്ലാം",
  "My Actions": "എന്റേത്",
  "Reverted": "പഴയപടിയാക്കി",
  "Undo action": "പഴയപടിയാക്കുക",
  "Undo Activity": "പഴയപടിയാക്കുക",
  "Revert Action": "പഴയപടിയാക്കുക",
  "Install REGISTERLY App": "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
  "Use standalone on your home screen or desktop": "ഹോം സ്ക്രീനിൽ നിന്ന് തുറക്കാം",
  "Install": "ഇൻസ്റ്റാൾ",
  "Sign Out": "ലോഗൗട്ട്",
  "Sign out of your account": "അക്കൗണ്ടിൽ നിന്ന് പുറത്തുകടക്കുക",
  "Profile Logs": "ഹാജർ ചരിത്രം",
  "My Activity Log": "ഞാൻ എടുത്തവ",
  "View your personal attendance and session logs": "നിങ്ങൾ എടുത്ത ഹാജർ കാണുക",
  "Assigned Classes": "എന്റെ ക്ലാസുകൾ",
  "Assigned Subjects": "എന്റെ വിഷയങ്ങൾ",
  "Class Teacher Of": "ക്ലാസ് ടീച്ചർ",
  "Quick Tools": "എളുപ്പവഴികൾ",
  "Timetable": "ടൈംടേബിൾ",
  "My Schedule": "എന്റെ ക്ലാസുകൾ",
  "Teacher Notice": "അധ്യാപകർക്ക്",
  "Open your personal timetable schedule": "ടൈംടേബിൾ തുറക്കുക",
  "Open teacher notifications & chat": "മെസേജുകൾ തുറക്കുക",
  "Print students data & export attendance report": "റിപ്പോർട്ട് പ്രിന്റ് / ഡൗൺലോഡ്",

  // Placeholders in Attendance & Report
  "Select Class & Subject": "ക്ലാസും വിഷയവും തിരഞ്ഞെടുക്കുക",
  "Choose a class and subject from the filters above to load the student roster and take attendance.": "മുകളിൽ ക്ലാസും വിഷയവും തിരഞ്ഞെടുത്താൽ ഹാജർ എടുക്കാം.",
  "Choose a class and subject from the filters above to generate full attendance analytics and sheets.": "മുകളിൽ ക്ലാസും വിഷയവും തിരഞ്ഞെടുത്താൽ റിപ്പോർട്ട് കാണാം.",
  "Choose class & subject above": "മുകളിൽ തിരഞ്ഞെടുക്കുക",

  // Settings Modals
  "Select Language": "ഭാഷ",
  "Default System Language": "ഇംഗ്ലീഷ്",
  "Current Password": "ഇപ്പോഴത്തെ പാസ്‌വേഡ്",
  "Current Password (optional for Google accounts)": "ഇപ്പോഴത്തെ പാസ്‌വേഡ് (Google ലോഗിന് വേണ്ട)",
  "New Password": "പുതിയ പാസ്‌വേഡ്",
  "New Password (min 6 characters) *": "പുതിയ പാസ്‌വേഡ് (6 അക്ഷരമെങ്കിലും) *",
  "New Password (min 6 chars) *": "പുതിയ പാസ്‌വേഡ് (6 അക്ഷരമെങ്കിലും) *",
  "Confirm New Password": "പുതിയ പാസ്‌വേഡ് വീണ്ടും",
  "Confirm Password": "പാസ്‌വേഡ് വീണ്ടും",
  "Update Password": "പാസ്‌വേഡ് മാറ്റുക",
  "6:00 AM Morning Schedule Alert": "രാവിലെ 6-ന് ക്ലാസ് വിവരം",
  "Summary notification for today's classes": "അന്നത്തെ ക്ലാസുകൾ അറിയിക്കും",
  "5-Minute Pre-Class Reminder": "ക്ലാസിന് 5 മിനിറ്റ് മുമ്പ്",
  "Alert before each scheduled period": "ഓരോ ക്ലാസിനും മുമ്പ് ഓർമ്മിപ്പിക്കും",
  "Device Vibration Alert": "വൈബ്രേഷൻ",
  "Vibrate phone when notifications arrive": "അറിയിപ്പ് വരുമ്പോൾ ഫോൺ വൈബ്രേറ്റ് ചെയ്യും",
  "Quick Tutorial": "ആപ്പ് ഗൈഡ്",

  // Sign In
  "Sign In": "ലോഗിൻ",
  "Create Account": "പുതിയ അക്കൗണ്ട്",
  "Continue with Google": "Google വഴി തുടരുക",
  "or with credentials": "അല്ലെങ്കിൽ",
  "Email or Username": "ഇമെയിൽ / യൂസർനെയിം",
  "Username or Email Address": "ഇമെയിൽ / യൂസർനെയിം",
  "Username or Email (Optional)": "ഇമെയിൽ / യൂസർനെയിം (വേണമെങ്കിൽ)",
  "Password": "പാസ്‌വേഡ്",
  "Forgot Password?": "പാസ്‌വേഡ് മറന്നോ?",
  "Sign In to REGISTERLY": "ലോഗിൻ ചെയ്യുക",
  "Create My Account": "അക്കൗണ്ട് ഉണ്ടാക്കുക",
  "Signing In...": "ലോഗിൻ ചെയ്യുന്നു...",
  "Creating Account...": "അക്കൗണ്ട് ഉണ്ടാക്കുന്നു...",
  "School Attendance & Management": "സ്കൂൾ ഹാജർ ആപ്പ്",
  "Teacher Portal & Attendance Management": "അധ്യാപകരുടെ ഹാജർ ആപ്പ്",
  "Sign in with Gmail or your Username & Password": "Gmail അല്ലെങ്കിൽ യൂസർനെയിം ഉപയോഗിക്കുക",
  "Email for a forgotten password (optional)": "പാസ്‌വേഡ് മറന്നാൽ ഉപയോഗിക്കാൻ ഇമെയിൽ (നിർബന്ധമില്ല)",
  "Your own or a parent's Gmail": "നിങ്ങളുടെയോ രക്ഷിതാവിന്റെയോ Gmail",
  "Please check the email address for a forgotten password": "പാസ്‌വേഡ് മറന്നാൽ ഉപയോഗിക്കാനുള്ള ഇമെയിൽ പരിശോധിക്കുക",
  "Forgot password": "പാസ്‌വേഡ് മറന്നോ",
  "We send a code to your email": "ഇമെയിലിലേക്ക് കോഡ് അയയ്ക്കും",
  "Username or Email *": "യൂസർനെയിം അല്ലെങ്കിൽ ഇമെയിൽ *",
  "Type what you sign in with": "ലോഗിൻ ചെയ്യുന്ന പേര് എഴുതുക",
  "If your account or student profile has no email, ask your school for a new password.": "അക്കൗണ്ടിലോ പ്രൊഫൈലിലോ ഇമെയിൽ ഇല്ലെങ്കിൽ സ്കൂളിൽ നിന്ന് പുതിയ പാസ്‌വേഡ് വാങ്ങുക.",
  "Send code": "കോഡ് അയയ്ക്കുക",
  "6-digit code *": "6 അക്ക കോഡ് *",
  "Code from the email": "ഇമെയിലിൽ വന്ന കോഡ്",
  "Passwords do not match.": "പാസ്‌വേഡുകൾ ഒരുപോലെയല്ല.",
  "New password": "പുതിയ പാസ്‌വേഡ്",
  "Changing...": "മാറ്റുന്നു...",
  "The code was sent to": "കോഡ് അയച്ചത്:",
  "It works for 10 minutes. If you do not see it, look in Spam.": "10 മിനിറ്റ് വരെ ഉപയോഗിക്കാം. കണ്ടില്ലെങ്കിൽ Spam നോക്കുക.",
  "Please enter your username or email": "യൂസർനെയിം അല്ലെങ്കിൽ ഇമെയിൽ എഴുതുക",
  "No account with an email address was found. Check what you typed, or ask your school for a new password.": "ഇമെയിൽ ഉള്ള അക്കൗണ്ട് കണ്ടില്ല. എഴുതിയത് പരിശോധിക്കുക, അല്ലെങ്കിൽ സ്കൂളിൽ നിന്ന് പുതിയ പാസ്‌വേഡ് വാങ്ങുക.",
  "More than one student uses this email. Please enter your username instead.": "ഈ ഇമെയിൽ ഒന്നിലധികം കുട്ടികൾക്കുണ്ട്. പകരം യൂസർനെയിം എഴുതുക.",
  "The email could not be sent. Please ask your school for a new password.": "ഇമെയിൽ അയയ്ക്കാനായില്ല. സ്കൂളിൽ നിന്ന് പുതിയ പാസ്‌വേഡ് വാങ്ങുക.",
  "Too many codes were sent for this account. Please wait an hour, or ask your school for a new password.": "ഒരുപാട് തവണ കോഡ് അയച്ചു. ഒരു മണിക്കൂർ കഴിഞ്ഞ് ശ്രമിക്കുക, അല്ലെങ്കിൽ സ്കൂളിൽ നിന്ന് പുതിയ പാസ്‌വേഡ് വാങ്ങുക.",
  "Please enter the 6-digit code": "6 അക്ക കോഡ് എഴുതുക",
  "This code no longer works. Please ask for a new one.": "ഈ കോഡ് ഇനി പ്രവർത്തിക്കില്ല. പുതിയത് വാങ്ങുക.",
  "Wrong code. Please check the email and try again.": "കോഡ് തെറ്റാണ്. ഇമെയിൽ നോക്കി വീണ്ടും ശ്രമിക്കുക.",
  "Password changed. You can now sign in with the new password.": "പാസ്‌വേഡ് മാറ്റി. ഇനി പുതിയ പാസ്‌വേഡ് ഉപയോഗിച്ച് ലോഗിൻ ചെയ്യാം.",
  "The photo could not be saved. Please try again in a moment.": "ഫോട്ടോ സേവ് ചെയ്യാനായില്ല. അല്പം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.",
  "Not Signed In": "ലോഗിൻ ചെയ്തിട്ടില്ല",
  "Guest Mode": "അതിഥി",

  // Admin Panel
  "Admin Control Center": "അഡ്മിൻ പാനൽ",
  "Super Admin": "സൂപ്പർ അഡ്മിൻ",
  "Institution identity, permissions, notices, data & backup controls": "സ്കൂൾ വിവരം, അനുമതി, അറിയിപ്പ്, ബാക്കപ്പ്",
  "Choose a category below to manage settings & controls": "വേണ്ട വിഭാഗം തിരഞ്ഞെടുക്കുക",
  "All Settings": "എല്ലാ സെറ്റിംഗ്സും",
  "App & Branding": "ആപ്പും ലോഗോയും",
  "Logo, icons, app & campus name": "ലോഗോ, ആപ്പിന്റെയും സ്കൂളിന്റെയും പേര്",
  "Logo, icons, app name & campus title": "ലോഗോ, ആപ്പിന്റെയും സ്കൂളിന്റെയും പേര്",
  "Permissions": "അനുമതികൾ",
  "Teachers tab, edit/delete & print access": "ആർക്കൊക്കെ എന്തൊക്കെ ചെയ്യാം",
  "Control Teachers tab, edit/delete & print access": "ആർക്കൊക്കെ എന്തൊക്കെ ചെയ്യാം",
  "Teachers & Roles": "അധ്യാപകരും ചുമതലയും",
  "Promote admin, edit or remove accounts": "അഡ്മിൻ ആക്കാം, അക്കൗണ്ട് മാറ്റാം",
  "Year & Promotion": "വർഷവും പ്രൊമോഷനും",
  "Academic year, promotion & alumni": "പുതിയ വർഷം, പ്രൊമോഷൻ, പഠിച്ചിറങ്ങിയവർ",
  "Academic year, promotion wizard & alumni directory": "പുതിയ വർഷം, പ്രൊമോഷൻ, പഠിച്ചിറങ്ങിയവർ",
  "Publish announcements & school events": "അറിയിപ്പും പരിപാടിയും ചേർക്കാം",
  "Create, edit & publish school notices and events": "അറിയിപ്പും പരിപാടിയും ചേർക്കാം",
  "Create, edit, and publish school notices & upcoming events for teachers and students": "അധ്യാപകർക്കും വിദ്യാർത്ഥികൾക്കും അറിയിപ്പ് നൽകാം",
  "Backup & Data": "ബാക്കപ്പും ഡാറ്റയും",
  "Archives, JSON/CSV export & reset": "ബാക്കപ്പ്, ഡൗൺലോഡ്, റീസെറ്റ്",
  "Backup, Archive & Data": "ബാക്കപ്പും ഡാറ്റയും",
  "Year-end archives, CSV/JSON export & danger zone": "ബാക്കപ്പ്, ഡൗൺലോഡ്, റീസെറ്റ്",
  "App & Campus Branding": "ആപ്പും ലോഗോയും",
  "App Icon & Photo": "ആപ്പ് ഐക്കൺ",
  "App Photo (Mobile, Launch & Header Icon)": "ആപ്പ് ഐക്കൺ",
  "Updates mobile home-screen icon, opening animation icon, and top header logo.": "ഫോണിലും ആപ്പിനുള്ളിലും ഈ ഐക്കൺ കാണും.",
  "Reset to Mamba Logo": "പഴയ ലോഗോ മതി",
  "Choose App, Header & Animation Icon": "ഐക്കൺ തിരഞ്ഞെടുക്കുക",
  "Upload Photo": "ഫോട്ടോ അപ്‌ലോഡ്",
  "Reset": "റീസെറ്റ്",
  "App & School Identity": "ആപ്പും സ്കൂളും",
  "App Name": "ആപ്പിന്റെ പേര്",
  "School Name": "സ്കൂളിന്റെ പേര്",
  "Campus / Institution Name": "സ്ഥാപനത്തിന്റെ പേര്",
  "Main application title shown in the header, splash screen, and mobile app icon.": "ആപ്പിൽ കാണുന്ന പേര്.",
  "Displays beneath the app name in the top header and on printed reports.": "ആപ്പിന്റെ മുകളിലും പ്രിന്റിലും കാണും.",
  "Save Names & Branding": "സേവ് ചെയ്യുക",
  "Save App Name & Branding": "സേവ് ചെയ്യുക",
  "Access & Permissions": "അനുമതികൾ",
  "Show Teachers Tab to All Users": "അധ്യാപകരുടെ പട്ടിക എല്ലാവർക്കും",
  "When disabled, Teachers tab is hidden for non-admin accounts": "ഓഫ് ചെയ്താൽ അഡ്മിന് മാത്രം കാണാം",
  "Access for Edit / Delete Buttons": "തിരുത്താനും ഡിലീറ്റ് ചെയ്യാനും അനുമതി",
  "Enable or disable edit & delete buttons for non-admin accounts": "ഓഫ് ചെയ്താൽ അഡ്മിന് മാത്രം പറ്റും",
  "Allow Student Details Print / Export": "വിദ്യാർത്ഥി വിവരങ്ങൾ പ്രിന്റ് ചെയ്യാൻ അനുമതി",
  "Show or hide student details print & CSV export button in Settings": "ഓഫ് ചെയ്താൽ പ്രിന്റ്, CSV ബട്ടൺ കാണില്ല",
  "Teachers & Accounts": "അധ്യാപകരും അക്കൗണ്ടുകളും",
  "Manage credentials & teacher profiles": "അക്കൗണ്ടുകൾ കൈകാര്യം ചെയ്യാം",
  "Manage credentials, admin roles & teacher profiles": "അക്കൗണ്ടുകൾ കൈകാര്യം ചെയ്യാം",
  "Academic Year & Promotion": "വർഷവും പ്രൊമോഷനും",
  "Save Year": "സേവ്",
  "Promotion Wizard": "ക്ലാസ് പ്രൊമോഷൻ",
  "Student Promotion Wizard": "ക്ലാസ് പ്രൊമോഷൻ",
  "Alumni & TC Directory": "പഠിച്ചിറങ്ങിയവർ, TC",
  "Recent Promotion Batches (1-Click Undo)": "കഴിഞ്ഞ പ്രൊമോഷനുകൾ",
  "Loading batches...": "ലോഡ് ചെയ്യുന്നു...",
  "No recent promotion batches.": "പ്രൊമോഷനുകളില്ല.",
  "Backup & Restore": "ബാക്കപ്പ്, റീസ്റ്റോർ",
  "Admin Only": "അഡ്മിന് മാത്രം",
  "Export full database snapshot as JSON, or restore school data from backup.": "മുഴുവൻ വിവരങ്ങളും ബാക്കപ്പ് എടുക്കാം, തിരിച്ചെടുക്കാം.",
  "Export Backup": "ബാക്കപ്പ് എടുക്കുക",
  "Import / Restore": "റീസ്റ്റോർ ചെയ്യുക",
  "Data Controls": "ഡാറ്റ മായ്ക്കൽ",
  "Danger Zone": "ശ്രദ്ധിക്കുക",
  "Clear Attendance": "ഹാജർ മായ്ക്കുക",
  "Reset App": "ആപ്പ് റീസെറ്റ്",
  "Remove": "നീക്കുക",
  "Delete account": "അക്കൗണ്ട് ഡിലീറ്റ് ചെയ്യുക",

  // Announcements, Events & Messages
  "Notice Board": "അറിയിപ്പുകൾ",
  "Announcements & Events": "അറിയിപ്പുകൾ",
  "Announcements & Circulars": "അറിയിപ്പുകൾ",
  "Events": "പരിപാടികൾ",
  "Upcoming Events": "വരുന്ന പരിപാടികൾ",
  "All Updates": "എല്ലാം",
  "Updates": "അറിയിപ്പുകൾ",
  "Official school circulars, important notices & upcoming events": "സ്കൂളിലെ അറിയിപ്പും പരിപാടിയും",
  "Edit in Admin": "തിരുത്തുക",
  "No Updates Yet": "അറിയിപ്പുകളില്ല",
  "Official school announcements and upcoming events published by the administration will appear here.": "പുതിയ അറിയിപ്പും പരിപാടിയും ഇവിടെ കാണാം.",
  "Loading school announcements & events...": "ലോഡ് ചെയ്യുന്നു...",
  "Loading announcements...": "ലോഡ് ചെയ്യുന്നു...",
  "Loading events...": "ലോഡ് ചെയ്യുന്നു...",
  "Loading notices...": "ലോഡ് ചെയ്യുന്നു...",
  "New Announcement": "പുതിയ അറിയിപ്പ്",
  "Edit Announcement": "അറിയിപ്പ് തിരുത്തുക",
  "Delete Announcement": "അറിയിപ്പ് ഡിലീറ്റ് ചെയ്യുക",
  "Delete Announcement?": "അറിയിപ്പ് ഡിലീറ്റ് ചെയ്യട്ടെ?",
  "Publish Announcement": "അറിയിപ്പ് നൽകുക",
  "Update Announcement": "അറിയിപ്പ് പുതുക്കുക",
  "Existing Announcements": "നൽകിയ അറിയിപ്പുകൾ",
  "No announcements yet. Create one on the left.": "അറിയിപ്പുകളില്ല.",
  "Cancel Edit": "തിരുത്തേണ്ട",
  "Title": "തലക്കെട്ട്",
  "Description": "വിവരണം",
  "Priority": "പ്രാധാന്യം",
  "Normal": "സാധാരണ",
  "Important": "പ്രധാനം",
  "Published": "നൽകി",
  "Draft": "ഡ്രാഫ്റ്റ്",
  "Refresh": "പുതുക്കുക",
  "New Event": "പുതിയ പരിപാടി",
  "Edit Event": "പരിപാടി തിരുത്തുക",
  "Delete Event": "പരിപാടി ഡിലീറ്റ് ചെയ്യുക",
  "Create Event": "പരിപാടി ചേർക്കുക",
  "Update Event": "പരിപാടി പുതുക്കുക",
  "Existing Events": "ചേർത്ത പരിപാടികൾ",
  "No events yet. Create one on the left.": "പരിപാടികളില്ല.",
  "Event Name": "പരിപാടിയുടെ പേര്",
  "Date": "തീയതി",
  "Time": "സമയം",
  "Location": "സ്ഥലം",
  "Completed": "കഴിഞ്ഞു",
  "Cancelled": "റദ്ദാക്കി",
  "Notice": "അറിയിപ്പ്",
  "Read More": "കൂടുതൽ",
  "Messages": "മെസേജുകൾ",
  "Teacher Notice Board": "മെസേജുകൾ",
  "Teacher Notice Board is Clean": "മെസേജുകളില്ല",
  "No announcements or messages have been posted yet. Type below to broadcast the first notice to all teachers!": "താഴെ എഴുതി എല്ലാ അധ്യാപകർക്കും അയയ്ക്കാം.",
  "Announcement": "അറിയിപ്പ്",
  "Event": "പരിപാടി",
  "Urgent": "അടിയന്തരം",
  "Meeting": "മീറ്റിംഗ്",
  "No Activity Logs": "ഒന്നുമില്ല",
  "No Actions Yet": "ഒന്നുമില്ല",
  "Recent activity will appear here.": "പുതിയ പ്രവർത്തനങ്ങൾ ഇവിടെ കാണാം.",
  "LIVE NOW": "ഇപ്പോൾ",
  "Desktop Fast Entry": "വേഗം ചേർക്കാൻ",
  "No subjects assigned to": "വിഷയം ചേർക്കാത്ത ക്ലാസ്:",
  "Live broadcast channel for teachers & staff": "എല്ലാ അധ്യാപകർക്കും കാണാം",
  "Templates:": "മാതൃകകൾ:",
  "Post": "അയയ്ക്കുക",
  "Posting...": "അയയ്ക്കുന്നു...",
  "Post Message": "മെസേജ് അയയ്ക്കുക",
  "Send Notice": "അറിയിപ്പ് അയയ്ക്കുക",
  "Broadcast": "എല്ലാവർക്കും",
  "You": "നിങ്ങൾ",
  "(edited)": "(തിരുത്തി)",
  "Press and hold to edit or delete": "തിരുത്താൻ അമർത്തിപ്പിടിക്കുക",
  "Notice Options": "മെസേജ്",
  "Copy Notice Text": "കോപ്പി ചെയ്യുക",
  "Message Content": "മെസേജ്",
  "Update your broadcast message to teachers & staff": "മെസേജ് മാറ്റി എഴുതാം",
  "Clear Chat History": "മെസേജുകൾ മായ്ക്കുക",
  "Clear All Messages": "എല്ലാം മായ്ക്കുക",

  // Timetable
  "My Timetable": "എന്റെ ടൈംടേബിൾ",
  "Class schedule & timetable slots": "ആഴ്ചയിലെ ക്ലാസുകൾ",
  "Weekly Schedule": "ആഴ്ചയിലെ ക്ലാസുകൾ",
  "Weekly Timetable": "ആഴ്ചയിലെ ടൈംടേബിൾ",
  "Add Slot": "ക്ലാസ് ചേർക്കുക",
  "Edit Slot": "തിരുത്തുക",
  "Delete Slot": "ഡിലീറ്റ് ചെയ്യുക",
  "Save Slot": "സേവ് ചെയ്യുക",
  "Add Timetable Slot": "ടൈംടേബിളിൽ ചേർക്കുക",
  "Days of Week": "ദിവസം",
  "Select one or more days": "ഒന്നിലധികം ദിവസം തിരഞ്ഞെടുക്കാം",
  "Time / Period": "സമയം",
  "Assigned Teacher (Email):": "ടീച്ചർ (ഇമെയിൽ):",
  "Room / Lab / Note (Optional)": "റൂം / കുറിപ്പ് (വേണമെങ്കിൽ)",
  "No timetable slots scheduled to display.": "ടൈംടേബിൾ ചേർത്തിട്ടില്ല.",
  "Drag to reorder slots": "ക്രമം മാറ്റാൻ നീക്കുക",
  "Loading timetable...": "ലോഡ് ചെയ്യുന്നു...",
  "Failed to load timetable": "ടൈംടേബിൾ ലോഡ് ആയില്ല",
  "Day": "ദിവസം",
  "Days": "ദിവസം",
  "All Days": "എല്ലാ ദിവസവും",
  "Period": "പീരിയഡ്",
  "Room": "റൂം",
  "Monday": "തിങ്കൾ",
  "Tuesday": "ചൊവ്വ",
  "Wednesday": "ബുധൻ",
  "Thursday": "വ്യാഴം",
  "Friday": "വെള്ളി",
  "Saturday": "ശനി",
  "Sunday": "ഞായർ",
  "Mon": "തിങ്കൾ",
  "Tue": "ചൊവ്വ",
  "Wed": "ബുധൻ",
  "Thu": "വ്യാഴം",
  "Fri": "വെള്ളി",
  "Sat": "ശനി",
  "Sun": "ഞായർ",

  // Months
  "Print report": "റിപ്പോർട്ട് പ്രിന്റ്",
  "All time": "ഇതുവരെ മുഴുവൻ",
  "Periods marked": "എടുത്ത പീരിയഡുകൾ",
  "Periods marked this month": "ഈ മാസം എടുത്ത പീരിയഡുകൾ",
  "Periods marked this year": "ഈ വർഷം എടുത്ത പീരിയഡുകൾ",
  "Periods marked so far": "ഇതുവരെ എടുത്ത പീരിയഡുകൾ",
  "Every period is marked ✓": "എല്ലാ പീരിയഡും എടുത്തു ✓",
  "The timetable was added later, so the total is not known.": "ടൈംടേബിൾ പിന്നീടാണ് ചേർത്തത്, അതിനാൽ ആകെ എണ്ണം അറിയില്ല.",
  "Add your timetable to see how many classes there are in total.": "ആകെ എത്ര ക്ലാസുണ്ടെന്ന് കാണാൻ നിങ്ങളുടെ ടൈംടേബിൾ ചേർക്കുക.",
  "No timetable yet, so the total is not known.": "ടൈംടേബിൾ ചേർത്തിട്ടില്ല, അതിനാൽ ആകെ എണ്ണം അറിയില്ല.",
  "No classes in this time.": "ഈ സമയത്ത് ക്ലാസുകളില്ല.",
  "Not marked": "എടുക്കാത്തവ",
  "Not marked yet": "ഇതുവരെ എടുത്തിട്ടില്ല",
  "Average student attendance": "കുട്ടികളുടെ ശരാശരി ഹാജർ",
  "Low student attendance, needs follow-up": "ഹാജർ കുറവാണ്, ശ്രദ്ധിക്കണം",
  "No attendance was taken in this time.": "ഈ സമയത്ത് ഹാജർ എടുത്തിട്ടില്ല.",
  "Days on which nobody took attendance count as holidays.": "ആരും ഹാജർ എടുക്കാത്ത ദിവസങ്ങൾ അവധിയായി കണക്കാക്കുന്നു.",
  "January": "ജനുവരി",
  "February": "ഫെബ്രുവരി",
  "March": "മാർച്ച്",
  "April": "ഏപ്രിൽ",
  "May": "മേയ്",
  "June": "ജൂൺ",
  "July": "ജൂലൈ",
  "August": "ഓഗസ്റ്റ്",
  "September": "സെപ്റ്റംബർ",
  "October": "ഒക്ടോബർ",
  "November": "നവംബർ",
  "December": "ഡിസംബർ",

  // Print & Export Center
  "Print & Export Reports": "പ്രിന്റും ഡൗൺലോഡും",
  "Choose a record type to print or export": "വേണ്ടത് തിരഞ്ഞെടുക്കുക",
  "Attendance Record": "ഹാജർ",
  "Students Data": "വിദ്യാർത്ഥി വിവരങ്ങൾ",
  "Teacher Activity": "അധ്യാപകർ",
  "2 Options": "2 തരം",
  "Individual": "ഒരാളുടേത്",
  "Monthly breakdown & PDF": "മാസം തിരിച്ച്, PDF",
  "CSV with class & subject": "ക്ലാസ്, വിഷയം തിരിച്ച് CSV",
  "Official student profile PDF": "പ്രൊഫൈൽ PDF",
  "Checkbox fields roster & CSV": "വേണ്ട വിവരങ്ങൾ മാത്രം, CSV",
  "Individual Attendance Report": "ഒരാളുടെ ഹാജർ റിപ്പോർട്ട്",
  "Print dynamic monthly attendance record": "മാസം തിരിച്ചുള്ള ഹാജർ",
  "Individual Student Data Report": "ഒരാളുടെ വിവരങ്ങൾ",
  "Print official student information record": "വിദ്യാർത്ഥിയുടെ വിവരം പ്രിന്റ് ചെയ്യാം",
  "Month / Academic Period": "മാസം",
  "Month / Period": "മാസം",
  "Full Academic Year (Month-wise Breakdown)": "വർഷം മുഴുവൻ (മാസം തിരിച്ച്)",
  "Print PDF Report": "PDF പ്രിന്റ്",
  "Print PDF Record": "PDF പ്രിന്റ്",
  "Print / Export Student Details": "വിദ്യാർത്ഥി വിവരങ്ങൾ",
  "Choose class and student fields to print or export": "ക്ലാസും വേണ്ട വിവരങ്ങളും തിരഞ്ഞെടുക്കുക",
  "Choose Student Details": "വേണ്ട വിവരങ്ങൾ",
  "Select All / None": "എല്ലാം / ഒന്നും വേണ്ട",
  "Stream / Year": "സ്ട്രീം / വർഷം",
  "Print Table Roster": "പട്ടിക പ്രിന്റ്",
  "Download CSV": "CSV ഡൗൺലോഡ്",
  "Export Attendance Report": "ഹാജർ റിപ്പോർട്ട് ഡൗൺലോഡ്",
  "Filter by class, subject, year & month": "ക്ലാസ്, വിഷയം, മാസം തിരഞ്ഞെടുക്കുക",
  "Included In Download:": "റിപ്പോർട്ടിൽ ഉള്ളത്:",
  "Student ID, Name, Roll No, Class, Total Sessions, Present, Absent, Leave, Percentage (%), and Status Evaluation.": "ഐഡി, പേര്, റോൾ നമ്പർ, ക്ലാസ്, ആകെ ക്ലാസ്, ഹാജർ, ലീവ്, ശതമാനം.",
  "Print Attendance Sheet": "ഹാജർ പട്ടിക പ്രിന്റ്",
  "Teacher Activity Report": "അധ്യാപക റിപ്പോർട്ട്",
  "Teaching sessions conducted & attendance logs": "എടുത്ത ക്ലാസുകളും ഹാജറും",
  "Filter by Class": "ക്ലാസ്",
  "Report Content:": "റിപ്പോർട്ടിൽ ഉള്ളത്:",
  "Print Activity Sheet": "റിപ്പോർട്ട് പ്രിന്റ്",
  "Loading teachers...": "ലോഡ് ചെയ്യുന്നു...",

  // Outcomers (new registrations)
  "Links": "ലിങ്കുകൾ",
  "Pending": "ബാക്കി",
  "Not Approved": "നിരസിച്ചവ",
  "Loading outcomer submissions...": "ലോഡ് ചെയ്യുന്നു...",
  "Approve & Add": "അംഗീകരിച്ച് ചേർക്കുക",
  "Approve": "അംഗീകരിക്കുക",
  "Reject": "നിരസിക്കുക",
  "Complete registration information submitted by the student": "വിദ്യാർത്ഥി നൽകിയ വിവരങ്ങൾ",

  // Personal Workspace
  "Your private corner — only visible to you": "നിങ്ങൾക്ക് മാത്രം കാണാം",
  "This is your private corner.": "ഇത് നിങ്ങളുടെ സ്വകാര്യ ഇടം.",
  "Your data stays safe, always.": "മറ്റാർക്കും കാണാനാവില്ല.",
  "Add your own classes,": "സ്വന്തം ക്ലാസും വിഷയവും",
  "subjects, students": "വിദ്യാർത്ഥികളും ചേർക്കാം",
  "Take & Record": "ഹാജർ എടുക്കാം",
  "Records & Data": "റിപ്പോർട്ടുകൾ",
  "My Classes": "എന്റെ ക്ലാസുകൾ",
  "My Subjects": "എന്റെ വിഷയങ്ങൾ",
  "My Students": "എന്റെ വിദ്യാർത്ഥികൾ",
  "No private classes yet": "ക്ലാസുകളില്ല",
  "Tap \"Add Class\" to get started": "\"ക്ലാസ് ചേർക്കുക\" അമർത്തുക",
  "No private subjects yet": "വിഷയങ്ങളില്ല",
  "Tap \"Add Subject\" to get started": "\"വിഷയം ചേർക്കുക\" അമർത്തുക",
  "Add Private Class": "സ്വന്തം ക്ലാസ് ചേർക്കുക",
  "Edit Private Class": "ക്ലാസ് തിരുത്തുക",
  "Add Private Subject": "സ്വന്തം വിഷയം ചേർക്കുക",
  "Edit Private Subject": "വിഷയം തിരുത്തുക",
  "Add Private Student": "വിദ്യാർത്ഥിയെ ചേർക്കുക",
  "Edit Private Student": "വിവരം തിരുത്തുക",
  "No classes — add one first": "ആദ്യം ക്ലാസ് ചേർക്കുക",
  "No classes": "ക്ലാസുകളില്ല",

  // Student Portal
  "Teacher Account Active:": "ടീച്ചർ അക്കൗണ്ട്:",
  "(Viewing Student Portal)": "(വിദ്യാർത്ഥി ആപ്പ്)",
  "Go to Teacher Portal": "ടീച്ചർ ആപ്പിലേക്ക്",
  "Student Portal": "വിദ്യാർത്ഥി ആപ്പ്",
  "Welcome, Student": "സ്വാഗതം",
  "My Attendance": "എന്റെ ഹാജർ",
  "My Attendance Portal": "എന്റെ ഹാജർ",
  "Calendar & Stats": "കലണ്ടറും കണക്കും",
  "Timetable & Subjects": "ടൈംടേബിളും വിഷയവും",
  "Class Schedule & Timetable": "ക്ലാസ് ടൈംടേബിൾ",
  "Weekly schedule for your class": "നിങ്ങളുടെ ക്ലാസിന്റെ ടൈംടേബിൾ",
  "Back to Home": "ഹോമിലേക്ക്",
  "Present Days": "ഹാജരായ ദിവസം",
  "Logged Present": "ഹാജർ",
  "My Enrolled Subjects": "എന്റെ വിഷയങ്ങൾ",
  "Subjects assigned to your class and assigned faculty": "വിഷയങ്ങളും പഠിപ്പിക്കുന്നവരും",
  "Loading subjects...": "ലോഡ് ചെയ്യുന്നു...",
  "Digital Study Materials": "പഠന സാമഗ്രികൾ",
  "No Study Materials Uploaded Yet": "പഠന സാമഗ്രികളില്ല",
  "Real-time attendance record maintained by school administration": "സ്കൂൾ രേഖയിലെ ഹാജർ",
  "Monthly Attendance Calendar": "ഹാജർ കലണ്ടർ",
  "Click on any date to inspect session details": "വിവരം കാണാൻ തീയതിയിൽ തൊടുക",
  "Click any calendar day to inspect recorded sessions.": "വിവരം കാണാൻ തീയതിയിൽ തൊടുക.",
  "Holiday / No Class": "അവധി",
  "No Date Selected": "തീയതി തിരഞ്ഞെടുത്തില്ല",
  "No Sessions Recorded": "ഹാജർ എടുത്തിട്ടില്ല",
  "No attendance sessions were recorded for your class on this date.": "ഈ ദിവസം ഹാജർ എടുത്തിട്ടില്ല.",
  "Subject-wise Attendance": "വിഷയം തിരിച്ച് ഹാജർ",
  "Breakdown of attendance percentage per subject": "ഓരോ വിഷയത്തിലെയും ശതമാനം",
  "Subject Attendance": "വിഷയത്തിലെ ഹാജർ",
  "Attendance History": "ഹാജർ ചരിത്രം",
  "All recorded institutional working sessions": "ഇതുവരെയുള്ള എല്ലാ ക്ലാസുകളും",
  "Campus Feed": "അറിയിപ്പുകൾ",
  "School circulars, notices & upcoming events": "സ്കൂളിലെ അറിയിപ്പും പരിപാടിയും",
  "No active campus circulars right now.": "പുതിയ അറിയിപ്പുകളില്ല.",
  "Notice Board is Clean": "അറിയിപ്പുകളില്ല",
  "No Classes Scheduled Today": "ഇന്ന് ക്ലാസില്ല",
  "No Classes Scheduled": "ക്ലാസില്ല",
  "Details": "വിവരം",
  "Student Identity Card": "ഐഡി കാർഡ്",
  "View Full Student Details": "മുഴുവൻ വിവരങ്ങളും",
  "Full Student Details": "മുഴുവൻ വിവരങ്ങളും",
  "Class & Roll": "ക്ലാസും റോളും",
  "Student details are locked for accuracy. Contact your class teacher or office to request any corrections.": "തിരുത്താൻ ക്ലാസ് ടീച്ചറെയോ ഓഫീസിനെയോ അറിയിക്കുക.",

  // Dialogs & less-used screens
  "Active Session": "ഈ വർഷം",
  "Open Archive JSON (Read-Only)": "പഴയ ബാക്കപ്പ് തുറക്കുക",
  "Open Archive Viewer": "പഴയ ബാക്കപ്പ് തുറക്കുക",
  "View & print past year records offline with zero DB load": "കഴിഞ്ഞ വർഷത്തെ വിവരങ്ങൾ കാണാം",
  "Search graduated & transferred students, print profiles": "പഠിച്ചിറങ്ങിയവരെ തിരയാം",
  "Graduated & transferred students separated from active classes": "പഠിച്ചിറങ്ങിയവരും TC വാങ്ങിയവരും",
  "Promote classes, auto-assign roll numbers by Rank & Undo": "കുട്ടികളെ അടുത്ത ക്ലാസിലേക്ക് മാറ്റാം",
  "Matches Google login email to connect profile & photo": "ലോഗിൻ ചെയ്യുന്ന ഇമെയിൽ നൽകുക",
  "(Email Linked)": "(ഇമെയിൽ വഴി)",
  "Click photo to upload, or enter Google Email to sync avatar.": "ഫോട്ടോയിൽ തൊട്ട് ചേർക്കുക, അല്ലെങ്കിൽ ഇമെയിൽ നൽകുക.",
  "Google Auth Connected": "Google കണക്ട് ആയി",
  "Change Active Date": "തീയതി മാറ്റുക",
  "Switch timetable & attendance date quickly": "മറ്റൊരു ദിവസത്തെ ഹാജർ എടുക്കാം",
  "2 Days Ago": "മിനിഞ്ഞാന്ന്",
  "Tomorrow": "നാളെ",
  "Or Select Any Date": "മറ്റൊരു തീയതി",
  "Apply Selected Date": "ഈ തീയതി മതി",
  "Guide More": "മുഴുവൻ ഗൈഡ്",
  "New Password (min 6 chars)": "പുതിയ പാസ്‌വേഡ് (6 അക്ഷരമെങ്കിലും)",
  "New Password (min 6 characters)": "പുതിയ പാസ്‌വേഡ് (6 അക്ഷരമെങ്കിലും)",
  "Student": "വിദ്യാർത്ഥി",
  "Shareable Portal Links": "ആപ്പ് ലിങ്കുകൾ",
  "Copy or share direct access links": "കോപ്പി ചെയ്യാം, ഷെയർ ചെയ്യാം",
  "1. For Teachers": "1. അധ്യാപകർക്ക്",
  "Staff Portal": "ടീച്ചർ ആപ്പ്",
  "Direct portal link for teachers to sign in, mark attendance, and manage classes.": "അധ്യാപകർക്ക് ലോഗിൻ ചെയ്യാനുള്ള ലിങ്ക്.",
  "2. For Students App": "2. വിദ്യാർത്ഥികൾക്ക്",
  "Full Student Portal app to view attendance, class timetable, updates, and profile.": "ഹാജറും ടൈംടേബിളും കാണാനുള്ള ലിങ്ക്.",
  "3. For Students — Submit Details Only": "3. പുതിയ വിദ്യാർത്ഥികൾക്ക്",
  "Form Only": "ഫോം മാത്രം",
  "Direct registration form with no login required. Submissions appear in Outcomers for teacher approval.": "ലോഗിൻ വേണ്ട. പൂരിപ്പിച്ചവ 'പുതിയവർ' എന്നതിൽ കാണാം.",
  "Export As:": "ഡൗൺലോഡ്:",
  "(Degree)": "(ഡിഗ്രി)",
  "(Plus One / Plus Two)": "(പ്ലസ് വൺ / പ്ലസ് ടു)",
  "Detailed breakdown of every teaching session conducted, class, subject, date & time, student attendance statistics, and signature verification blocks.": "എടുത്ത ഓരോ ക്ലാസും തീയതിയും ഹാജർ കണക്കും.",
  "Completed Attendance": "എടുത്ത ഹാജർ",
  "Classes and subjects where attendance has already been taken:": "ഹാജർ എടുത്ത ക്ലാസുകൾ:",
  "Tap any session to edit or delete attendance": "തിരുത്താൻ ക്ലാസിൽ തൊടുക",
  "Today's Class Schedule": "ഇന്നത്തെ ക്ലാസുകൾ",
  "Classes scheduled for today with attendance status:": "ഹാജർ എടുത്തോ എന്ന് ഇവിടെ കാണാം:",
  "Tap any slot to jump directly to attendance": "ഹാജർ എടുക്കാൻ ക്ലാസിൽ തൊടുക",
  "Install App Now": "ഇൻസ്റ്റാൾ ചെയ്യുക",
  "Install Student App": "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
  "Student App": "വിദ്യാർത്ഥി ആപ്പ്",
  "Install the Students App on your home screen for fast access to your ID card, notices, and attendance.": "ഐഡി കാർഡ്, അറിയിപ്പുകൾ, ഹാജർ വേഗം കാണാം.",
  "Continue in Browser": "ബ്രൗസറിൽ തുടരുക",
  "Welcome to Student App!": "സ്വാഗതം!",
  "Already added by your teacher? Connect your existing profile in seconds. New student? Submit your details below.": "ടീച്ചർ ചേർത്തിട്ടുണ്ടെങ്കിൽ പ്രൊഫൈൽ കണക്ട് ചെയ്യുക. പുതിയ ആളാണെങ്കിൽ വിവരങ്ങൾ നൽകുക.",
  "Already Enrolled? Connect Profile": "പ്രൊഫൈൽ കണക്ട് ചെയ്യുക",
  "New Student? Submit Details": "പുതിയ ആൾ? വിവരം നൽകുക",
  "Connect Existing Profile": "പ്രൊഫൈൽ കണക്ട് ചെയ്യുക",
  "Link your new login to your enrolled class record": "ക്ലാസിലെ നിങ്ങളുടെ പേരുമായി ചേർക്കാം",
  "Verify My Details": "വിവരം നൽകി",
  "Teacher Code": "ടീച്ചറുടെ കോഡ്",
  "Verify & Connect My Profile": "കണക്ട് ചെയ്യുക",
  "Class & Roll No.": "ക്ലാസ്, റോൾ നമ്പർ",
  "Registered Mobile Number": "രജിസ്റ്റർ ചെയ്ത ഫോൺ",
  "6-Character Connect Code *": "6 അക്ഷര കോഡ് *",
  "Please Complete Your Student Registration": "നിങ്ങളുടെ വിവരങ്ങൾ നൽകുക",
  "Welcome! Please submit your student details to activate your student dashboard, timetable, attendance portal, and digital ID card.": "വിവരങ്ങൾ നൽകിയാൽ ഹാജർ, ടൈംടേബിൾ, ഐഡി കാർഡ് കാണാം.",
  "Student Registration Form": "രജിസ്ട്രേഷൻ ഫോം",
  "Fill all required (*) details carefully": "* ഉള്ളവ നിർബന്ധം",
  "Student Photo (Optional)": "ഫോട്ടോ (വേണമെങ്കിൽ)",
  "Submit & Open Student App": "സമർപ്പിക്കുക",
  "Submitting Details...": "സമർപ്പിക്കുന്നു...",
  "Student Submission": "അപേക്ഷ",
  "Subject notes, documents, and reference files": "നോട്ടുകളും ഫയലുകളും",
  "Your teachers have not uploaded files for your class subjects yet. Newly published notes will appear here.": "പുതിയ നോട്ടുകൾ ഇവിടെ കാണാം.",
  "Clear Attendance Data": "ഹാജർ മായ്ക്കുക",
  "Are you sure you want to clear attendance records? Teachers, students, classes, subjects, and student details will NOT be deleted.": "എല്ലാ ഹാജറും മായ്ക്കട്ടെ? ക്ലാസ്, വിദ്യാർത്ഥി, അധ്യാപക വിവരങ്ങൾ പോകില്ല.",
  "Full App Reset (Like New)": "ആപ്പ് മുഴുവൻ റീസെറ്റ്",
  "Are you sure you want to wipe all app data like new? All students, classes, subjects, attendance, logs, and settings will be completely reset.": "ആപ്പിലെ എല്ലാ വിവരങ്ങളും മായ്ക്കട്ടെ? വിദ്യാർത്ഥികൾ, ക്ലാസുകൾ, വിഷയങ്ങൾ, ഹാജർ, സെറ്റിംഗ്സ് എല്ലാം പോകും.",
  "Wipe Everything": "എല്ലാം മായ്ക്കുക",
  "Clear Data:": "ഹാജർ മായ്ക്കുക:",
  "Reset App:": "ആപ്പ് റീസെറ്റ്:",
  "Year-End Archive & Cleanup": "വർഷാവസാന ബാക്കപ്പ്",
  "Full Year JSON Archive": "മുഴുവൻ ബാക്കപ്പ് (JSON)",
  "Preview & Confirm →": "നോക്കി ഉറപ്പിക്കുക →",
  "Confirm & Promote": "പ്രൊമോട്ട് ചെയ്യുക",
  "Class-wise": "ഓരോ ക്ലാസായി",
  "Whole School": "മുഴുവൻ സ്കൂളും",
  "Next Academic Year": "അടുത്ത വർഷം",
  "New Roll Number Order": "പുതിയ റോൾ നമ്പർ",
  "By Rank (Smart Auto)": "റാങ്ക് അനുസരിച്ച്",
  "Keep Previous Roll": "പഴയ നമ്പർ തന്നെ",
  "Alphabetical (A–Z)": "അക്ഷരക്രമം (A–Z)",
  "Source Class": "ഇപ്പോഴത്തെ ക്ലാസ്",
  "Promote To": "പുതിയ ക്ലാസ്",
  "Retain": "അതേ ക്ലാസിൽ",
  "↩ Undo": "↩ പഴയപടി",
  "← Back": "← തിരികെ",
  "A full undo snapshot will be saved automatically so you can revert with 1 click anytime.": "തെറ്റിയാൽ പിന്നീട് പഴയപടിയാക്കാം.",

  // Input hints
  "Install App to Device": "ആപ്പ് ഇൻസ്റ്റാൾ ചെയ്യുക",
  "Announcements, Events & Messages": "അറിയിപ്പും മെസേജും",
  "Toggle Light / Dark Mode": "ലൈറ്റ് / ഡാർക്ക് മോഡ്",
  "Click to change app date": "തീയതി മാറ്റുക",
  "Search announcements by text, sender name, or email...": "മെസേജ് തിരയുക...",
  "Write an announcement or message to all teachers...": "മെസേജ് എഴുതുക...",
  "Type your updated announcement text here...": "മെസേജ് എഴുതുക...",
  "Search announcements & events...": "അറിയിപ്പ് തിരയുക...",
  "Search submissions...": "പേര് തിരയുക...",
  "Write the announcement details...": "വിവരങ്ങൾ എഴുതുക...",
  "Optional event details...": "വിവരങ്ങൾ (വേണമെങ്കിൽ)",
  "Teacher full name": "ടീച്ചറുടെ പേര്",
  "Teacher name": "ടീച്ചറുടെ പേര്",
  "Select class": "ക്ലാസ് തിരഞ്ഞെടുക്കുക",
  "Auto-calculated": "തനിയെ വരും",
  "Auto": "തനിയെ",
  "10-digit mobile": "10 അക്ക നമ്പർ",
  "10-digit mobile number": "10 അക്ക നമ്പർ",
  "10-digit student mobile": "10 അക്ക നമ്പർ",
  "10-digit parent mobile": "10 അക്ക നമ്പർ",
  "House Name, Street, Post Office": "വീട്ടുപേര്, സ്ഥലം, പോസ്റ്റ്",
  "House Name / Street": "വീട്ടുപേര് / സ്ഥലം",
  "Full Address / House Name": "വിലാസം / വീട്ടുപേര്",
  "Place / Town": "സ്ഥലം",
  "6-digit PIN": "6 അക്കം",
  "6 digits": "6 അക്കം",
  "Mother's mobile": "10 അക്ക നമ്പർ",
  "WhatsApp No.": "വാട്സ്ആപ്പ് നമ്പർ",
  "Institution": "സ്ഥാപനം",
  "Optional": "വേണമെങ്കിൽ",
  "Enter current password": "ഇപ്പോഴത്തെ പാസ്‌വേഡ്",
  "Enter new password": "പുതിയ പാസ്‌വേഡ്",
  "Confirm new password": "പുതിയ പാസ്‌വേഡ് വീണ്ടും",
  "Re-enter new password": "പുതിയ പാസ്‌വേഡ് വീണ്ടും",
  "Re-enter password": "പാസ്‌വേഡ് വീണ്ടും",
  "Enter password": "പാസ്‌വേഡ്",
  "Min 6 chars": "6 അക്ഷരമെങ്കിലും",
  "Write a remark for this student...": "കുറിപ്പ് എഴുതുക...",
  "Add a teacher remark...": "കുറിപ്പ് എഴുതുക...",
  "Go Back": "തിരികെ",
  "Previous Month": "കഴിഞ്ഞ മാസം",
  "Next Month": "അടുത്ത മാസം",

  // Common Buttons
  "Save": "സേവ് ചെയ്യുക",
  "Saving...": "സേവ് ചെയ്യുന്നു...",
  "Updating...": "പുതുക്കുന്നു...",
  "Verifying...": "പരിശോധിക്കുന്നു...",
  "Loading...": "ലോഡ് ചെയ്യുന്നു...",
  "Cancel": "വേണ്ട",
  "Close": "അടയ്ക്കുക",
  "Confirm": "ഉറപ്പിക്കുക",
  "Confirmation": "ഉറപ്പാണോ?",
  "Delete": "ഡിലീറ്റ്",
  "Edit": "തിരുത്തുക",
  "Update": "പുതുക്കുക",
  "Copy": "കോപ്പി",
  "Copied!": "കോപ്പി ആയി",
  "Share": "ഷെയർ",
  "Back": "തിരികെ",
  "Search": "തിരയുക",
  "Total": "ആകെ",
  "optional": "വേണമെങ്കിൽ",
  "(optional)": "(വേണമെങ്കിൽ)",
  "(Optional)": "(വേണമെങ്കിൽ)",
  "Discard Changes?": "മാറ്റങ്ങൾ കളയട്ടെ?",
  "You have unsaved changes. Discard changes?": "മാറ്റങ്ങൾ സേവ് ചെയ്തിട്ടില്ല. കളയട്ടെ?",
  "Delete this remark? This cannot be undone.": "കുറിപ്പ് ഡിലീറ്റ് ചെയ്യട്ടെ? പിന്നെ തിരിച്ചുകിട്ടില്ല.",
  "Edit your remark below:": "കുറിപ്പ് മാറ്റി എഴുതുക:",
  "Delete this timetable slot?": "ഈ ക്ലാസ് ടൈംടേബിളിൽ നിന്ന് ഡിലീറ്റ് ചെയ്യട്ടെ?",
  "Delete this announcement?": "ഈ അറിയിപ്പ് ഡിലീറ്റ് ചെയ്യട്ടെ?",
  "Delete this event?": "ഈ പരിപാടി ഡിലീറ്റ് ചെയ്യട്ടെ?",
  "Are you sure you want to delete this broadcast notice?": "ഈ മെസേജ് ഡിലീറ്റ് ചെയ്യട്ടെ?",
  "Are you sure you want to delete all chat history? This cannot be undone.": "എല്ലാ മെസേജും ഡിലീറ്റ് ചെയ്യട്ടെ? പിന്നെ തിരിച്ചുകിട്ടില്ല.",

  // Toasts
  "Language changed to English": "ഭാഷ ഇംഗ്ലീഷാക്കി",
  "Language changed to Malayalam": "ഭാഷ മലയാളമാക്കി",
  "Dark Mode Activated": "ഡാർക്ക് മോഡ് ഓൺ",
  "Light Mode Activated": "ലൈറ്റ് മോഡ് ഓൺ",
  "Attendance saved successfully": "ഹാജർ സേവ് ആയി",
  "Attendance saved & updated successfully!": "ഹാജർ സേവ് ആയി",
  "Attendance deleted successfully": "ഹാജർ ഡിലീറ്റ് ആയി",
  "Attendance deleted": "ഹാജർ ഡിലീറ്റ് ആയി",
  "Attendance record deleted!": "ഹാജർ ഡിലീറ്റ് ആയി",
  "Failed to save attendance": "ഹാജർ സേവ് ആയില്ല",
  "Class saved successfully": "ക്ലാസ് ചേർത്തു",
  "Class updated successfully": "ക്ലാസ് പുതുക്കി",
  "Class deleted successfully": "ക്ലാസ് ഡിലീറ്റ് ആയി",
  "Class order updated!": "ക്രമം മാറ്റി",
  "Subject saved successfully": "വിഷയം ചേർത്തു",
  "Subject updated successfully": "വിഷയം പുതുക്കി",
  "Subject deleted successfully": "വിഷയം ഡിലീറ്റ് ആയി",
  "Subject order updated!": "ക്രമം മാറ്റി",
  "Teacher order updated!": "ക്രമം മാറ്റി",
  "Student enrolled successfully": "വിദ്യാർത്ഥിയെ ചേർത്തു",
  "Student updated successfully": "വിവരം പുതുക്കി",
  "Student deleted successfully": "വിദ്യാർത്ഥിയെ ഡിലീറ്റ് ചെയ്തു",
  "Profile updated successfully": "പ്രൊഫൈൽ പുതുക്കി",
  "Password changed successfully": "പാസ്‌വേഡ് മാറ്റി",
  "Password copied": "പാസ്‌വേഡ് കോപ്പി ആയി",
  "Signed out successfully": "ലോഗൗട്ട് ആയി",
  "Photo selected!": "ഫോട്ടോ തിരഞ്ഞെടുത്തു",
  "Photo selected! Save Changes to apply.": "ഫോട്ടോ തിരഞ്ഞെടുത്തു. ഇനി സേവ് ചെയ്യുക.",
  "Photo uploaded successfully": "ഫോട്ടോ അപ്‌ലോഡ് ആയി",
  "Photo saved!": "ഫോട്ടോ സേവ് ആയി",
  "Processing photo...": "ഫോട്ടോ തയ്യാറാക്കുന്നു...",
  "Uploading photo...": "ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുന്നു...",
  "Uploading teacher photo...": "ഫോട്ടോ അപ്‌ലോഡ് ചെയ്യുന്നു...",
  "Saving to storage...": "സേവ് ചെയ്യുന്നു...",
  "Timetable slot added!": "ടൈംടേബിളിൽ ചേർത്തു",
  "Timetable slot updated!": "ടൈംടേബിൾ പുതുക്കി",
  "Slot deleted.": "ഡിലീറ്റ് ആയി",
  "Remark added!": "കുറിപ്പ് ചേർത്തു",
  "Remark updated!": "കുറിപ്പ് പുതുക്കി",
  "Remark deleted": "കുറിപ്പ് ഡിലീറ്റ് ആയി",
  "Announcement updated": "അറിയിപ്പ് പുതുക്കി",
  "Announcement deleted": "അറിയിപ്പ് ഡിലീറ്റ് ആയി",
  "Event deleted": "പരിപാടി ഡിലീറ്റ് ആയി",
  "Notice copied to clipboard": "കോപ്പി ആയി",
  "Link copied!": "ലിങ്ക് കോപ്പി ആയി",
  "Student registration form link copied!": "ലിങ്ക് കോപ്പി ആയി",
  "Student Portal link copied to clipboard!": "ലിങ്ക് കോപ്പി ആയി",
  "Teacher joining link copied to clipboard!": "ലിങ്ക് കോപ്പി ആയി",
  "All chat history cleared": "മെസേജുകൾ മായ്ച്ചു",
  "CSV downloaded successfully!": "CSV ഡൗൺലോഡ് ആയി",
  "Attendance CSV downloaded successfully!": "CSV ഡൗൺലോഡ് ആയി",
  "Teacher Activity CSV downloaded successfully!": "CSV ഡൗൺലോഡ് ആയി",
  "Generating CSV file...": "CSV തയ്യാറാക്കുന്നു...",
  "Preparing A4 Attendance Sheet...": "പ്രിന്റ് തയ്യാറാക്കുന്നു...",
  "Preparing A4 Printable Sheet...": "പ്രിന്റ് തയ്യാറാക്കുന്നു...",
  "Preparing Individual Attendance Report...": "പ്രിന്റ് തയ്യാറാക്കുന്നു...",
  "Preparing Student Information Record...": "പ്രിന്റ് തയ്യാറാക്കുന്നു...",
  "Preparing Teacher Activity Sheet...": "പ്രിന്റ് തയ്യാറാക്കുന്നു...",
  "Generating Printable Student Roster...": "പ്രിന്റ് തയ്യാറാക്കുന്നു...",
  "Fetching attendance data...": "ലോഡ് ചെയ്യുന്നു...",
  "Fetching teacher activity records...": "ലോഡ് ചെയ്യുന്നു...",
  "Please fill in all required fields": "വേണ്ട വിവരങ്ങളെല്ലാം നൽകുക",
  "Please select a class": "ക്ലാസ് തിരഞ്ഞെടുക്കുക",
  "Please select a class first": "ആദ്യം ക്ലാസ് തിരഞ്ഞെടുക്കുക",
  "Please select a class and subject to load a report first.": "ആദ്യം ക്ലാസും വിഷയവും തിരഞ്ഞെടുക്കുക",
  "Please select a student": "വിദ്യാർത്ഥിയെ തിരഞ്ഞെടുക്കുക",
  "Please select a teacher": "ടീച്ചറെ തിരഞ്ഞെടുക്കുക",
  "Please select a date": "തീയതി തിരഞ്ഞെടുക്കുക",
  "Please select at least one field to include": "ഒരു വിവരമെങ്കിലും തിരഞ്ഞെടുക്കുക",
  "Please select at least one field to include in the roster": "ഒരു വിവരമെങ്കിലും തിരഞ്ഞെടുക്കുക",
  "Please select at least one day, time, class and subject.": "ദിവസം, സമയം, ക്ലാസ്, വിഷയം നൽകുക",
  "Please sign in first": "ആദ്യം ലോഗിൻ ചെയ്യുക",
  "Please sign in to access REGISTERLY": "ആദ്യം ലോഗിൻ ചെയ്യുക",
  "Please enter full name": "പേര് നൽകുക",
  "Please write a remark first": "കുറിപ്പ് എഴുതുക",
  "Remark text cannot be empty": "കുറിപ്പ് എഴുതുക",
  "Message text cannot be empty": "മെസേജ് എഴുതുക",
  "Class name is required": "ക്ലാസിന്റെ പേര് നൽകുക",
  "Subject name is required": "വിഷയത്തിന്റെ പേര് നൽകുക",
  "Student name is required": "വിദ്യാർത്ഥിയുടെ പേര് നൽകുക",
  "Teacher name is required": "ടീച്ചറുടെ പേര് നൽകുക",
  "Student ID is required": "ഐഡി നൽകുക",
  "Student ID is already assigned. Please choose a unique ID.": "ഈ ഐഡി മറ്റൊരാൾക്കുണ്ട്. വേറെ നൽകുക.",
  "Title and description are required": "തലക്കെട്ടും വിവരണവും നൽകുക",
  "Event name and date are required": "പേരും തീയതിയും നൽകുക",
  "New passwords do not match": "രണ്ട് പാസ്‌വേഡും ഒന്നല്ല",
  "New password must be at least 6 characters": "പാസ്‌വേഡിൽ 6 അക്ഷരമെങ്കിലും വേണം",
  "New password must be at least 6 characters long": "പാസ്‌വേഡിൽ 6 അക്ഷരമെങ്കിലും വേണം",
  "Image file size must be less than 15MB": "ഫോട്ടോ 15MB-യിൽ കുറവാകണം",
  "File too large. Max 5MB allowed.": "ഫയൽ 5MB-യിൽ കൂടരുത്",
  "Image is too large. Maximum file size is 5MB.": "ഫോട്ടോ 5MB-യിൽ കൂടരുത്",
  "Invalid format. Please upload JPG, PNG, or WebP.": "JPG, PNG, WebP ഫോട്ടോ മാത്രം",
  "Please select a valid image file (PNG, JPG, WebP)": "JPG, PNG, WebP ഫോട്ടോ മാത്രം",
  "No students to export": "വിദ്യാർത്ഥികളില്ല",
  "No students found for selected class": "ഈ ക്ലാസിൽ വിദ്യാർത്ഥികളില്ല",
  "No attendance records found for selected filters": "ഹാജർ വിവരങ്ങളില്ല",
  "Student information not found": "വിദ്യാർത്ഥിയുടെ വിവരം കണ്ടില്ല",
  "Morning timetable snoozed for 15 mins": "15 മിനിറ്റ് കഴിഞ്ഞ് ഓർമ്മിപ്പിക്കാം",
  "Class reminder snoozed for 2 mins": "2 മിനിറ്റ് കഴിഞ്ഞ് ഓർമ്മിപ്പിക്കാം",
  "Select subject": "വിഷയം തിരഞ്ഞെടുക്കുക",
  "Nothing to choose yet": "ഇവിടെ ഒന്നുമില്ല",
  "Choose a class": "ക്ലാസ് തിരഞ്ഞെടുക്കുക",
  "Pick a class to see the report.": "റിപ്പോർട്ട് കാണാൻ ക്ലാസ് തിരഞ്ഞെടുക്കുക.",
  "class average": "ക്ലാസ് ശരാശരി",
  "sessions": "ക്ലാസുകൾ",
  "present": "ഹാജർ",
  "absent": "ഇല്ല",
  "leave": "ലീവ്",
  "total": "ആകെ",
  "Excellent": "മികച്ചത്",
  "Regular": "നല്ലത്",
  "Warning": "ശ്രദ്ധിക്കുക",
  "Critical": "വളരെ കുറവ്",
  "90% and up": "90% മുതൽ",
  "75 to 89%": "75 – 89%",
  "60 to 74%": "60 – 74%",
  "Below 60%": "60%-ൽ താഴെ",
  "Needs attention": "ശ്രദ്ധ വേണ്ടവർ",
  "See all": "എല്ലാം കാണുക",
  "Show all": "എല്ലാവരും",
  "All students": "എല്ലാ കുട്ടികളും",
  "Print sheet": "പ്രിന്റ്",
  "No attendance was taken in this period": "ഈ കാലയളവിൽ ഹാജർ എടുത്തിട്ടില്ല",
  "Could not load the report": "റിപ്പോർട്ട് ലഭിച്ചില്ല",
  "Try again": "വീണ്ടും ശ്രമിക്കുക",
  "Choose months": "മാസം തിരഞ്ഞെടുക്കുക",
  "Choose a month": "ഒരു മാസം തിരഞ്ഞെടുക്കുക",
  "This month": "ഈ മാസം",
  "This year": "ഈ വർഷം",
  "Last year": "കഴിഞ്ഞ വർഷം",
  "Full course": "മുഴുവൻ കോഴ്സ്",
  "All years": "എല്ലാ വർഷവും",
  "Show the full year": "മുഴുവൻ വർഷം കാണിക്കുക",
  "Show 1 month": "1 മാസം കാണിക്കുക",
  "Class by class": "ഓരോ ക്ലാസിലും",
  "Year by year": "ഓരോ വർഷവും",
  "Last absences": "അവസാനം വരാത്ത ദിവസങ്ങൾ",
  "See every session": "എല്ലാ ക്ലാസും കാണുക",
  "There is no attendance to print for this period.": "ഈ കാലയളവിൽ പ്രിന്റ് ചെയ്യാൻ ഹാജർ ഇല്ല.",
  "Course saved": "കോഴ്സ് സേവ് ചെയ്തു",
  "Junior course starts from": "ജൂനിയർ കോഴ്സ് തുടങ്ങുന്ന ക്ലാസ്",
  "Reports can show the whole course up to Class 10 together": "10 വരെയുള്ള മുഴുവൻ കോഴ്സും റിപ്പോർട്ടിൽ ഒരുമിച്ച് കാണാം",

  // Profile and admin panel
  "Notifications": "നോട്ടിഫിക്കേഷൻ",
  "Dark mode": "ഡാർക്ക് മോഡ്",
  "App Guide": "ആപ്പ് ഗൈഡ്",
  "Tools": "വേണ്ടവ",
  "Settings": "സെറ്റിംഗ്സ്",
  "Activities": "പ്രവർത്തനങ്ങൾ",
  "Recent activity": "ചരിത്രം",
  "Mine": "എന്റേത്",
  "Teacher notice": "അധ്യാപകരുടെ മെസേജ്",
  "Name & photo": "പേരും ഫോട്ടോയും",
  "Students, teachers, classes & subjects": "വിദ്യാർത്ഥികൾ, അധ്യാപകർ, ക്ലാസ്, വിഷയം",
  "Show more": "കൂടുതൽ കാണുക",
  "Show less": "ചുരുക്കുക",
  "No activity yet": "ഒന്നുമില്ല",
  "Deleted": "ഡിലീറ്റ് ചെയ്തു",
  "Logo, icon and names": "ലോഗോ, ഐക്കൺ, പേര്",
  "What teachers can do": "അധ്യാപകർക്ക് എന്തൊക്കെ ചെയ്യാം",
  "Accounts and admins": "അക്കൗണ്ടുകളും അഡ്മിനും",
  "Academic year, alumni": "അധ്യയന വർഷം, പഠിച്ചിറങ്ങിയവർ",
  "Publish and edit": "ചേർക്കാം, തിരുത്താം",
  "Export, restore, reset": "ബാക്കപ്പ്, റീസ്റ്റോർ, റീസെറ്റ്",
  "App logo": "ആപ്പ് ലോഗോ",
  "Home screen, splash, header": "ഫോണിലും ആപ്പിനുള്ളിലും കാണും",
  "App name": "ആപ്പിന്റെ പേര്",
  "Institution name": "സ്ഥാപനത്തിന്റെ പേര്",
  "Teachers tab": "അധ്യാപകരുടെ പട്ടിക",
  "Visible to all users": "എല്ലാവർക്കും കാണാം",
  "Edit & delete": "തിരുത്തലും ഡിലീറ്റും",
  "Allowed for non-admins": "അഡ്മിൻ അല്ലാത്തവർക്കും",
  "Print & export": "പ്രിന്റും ഡൗൺലോഡും",
  "Student details, CSV": "വിദ്യാർത്ഥി വിവരങ്ങൾ, CSV",
  "Changes save automatically.": "മാറ്റങ്ങൾ താനേ സേവ് ആകും.",
  "Search class, teacher or subject": "ക്ലാസ്, ടീച്ചർ, വിഷയം തിരയുക",
  "Search name, email, class or subject": "പേര്, ക്ലാസ്, വിഷയം തിരയുക",
  "Search students": "പേര് തിരയുക",
  "Sort students": "ക്രമം",
  "No class found": "ക്ലാസ് കണ്ടില്ല",
  "No teacher found": "ആരെയും കണ്ടില്ല",
  "No classes added yet.": "ക്ലാസുകളില്ല.",
  "No teachers added yet.": "അധ്യാപകരില്ല.",
  "Failed to save the order": "ക്രമം സേവ് ആയില്ല",
  "Add": "ചേർക്കുക",
  "Drag to reorder": "ക്രമം മാറ്റാൻ വലിക്കുക",
  "Add student": "ചേർക്കുക",
  "Add teacher": "ടീച്ചറെ ചേർക്കുക",
  "Add subject": "വിഷയം ചേർക്കുക",
  "Enrolled": "ചേർത്തവർ",
  "Search name, class or ID": "പേര്, ക്ലാസ്, ഐഡി തിരയുക",
  "No match found": "ഒന്നും കണ്ടില്ല",
  "Nothing waiting for approval": "പുതിയ അപേക്ഷകളില്ല",
  "No students here yet": "ഇവിടെ ആരുമില്ല",
  "Move back to pending": "ബാക്കിയിലേക്ക് മാറ്റുക",
  "Moved back to pending": "ബാക്കിയിലേക്ക് മാറ്റി",
  "Not filled": "എഴുതിയിട്ടില്ല",
  "Submitted on": "അയച്ചത്",
  "Reason": "കാരണം",
  "Reason (optional)": "കാരണം (വേണമെങ്കിൽ)",
  "Teacher: —": "ടീച്ചർ: —",
  "Less": "ചുരുക്കുക",
  "Refresh submissions": "പുതുക്കുക",
  "The student will see a message to verify their details and submit again.": "വിവരങ്ങൾ ശരിയാക്കി വീണ്ടും അയക്കാൻ വിദ്യാർത്ഥിക്ക് സന്ദേശം കാണാം.",
  "Father's Mobile": "പിതാവിന്റെ ഫോൺ",
  "Previous School / College": "മുൻ സ്കൂൾ / കോളേജ്",
  "Rank / Merit": "റാങ്ക്",
  "Search teachers": "അധ്യാപകരെ തിരയുക",
  "Tap a person to edit, change role, reset password or remove.": "മാറ്റം വരുത്താൻ ആളുടെ പേരിൽ തൊടുക.",
  "No match": "ആരുമില്ല",
  "Edit account": "അക്കൗണ്ട് തിരുത്തുക",
  "Name": "പേര്",
  "Email": "ഇമെയിൽ",
  "Role": "ചുമതല",
  "You cannot remove yourself or your own admin role.": "സ്വന്തം അക്കൗണ്ടോ അഡ്മിൻ ചുമതലയോ നീക്കാനാകില്ല.",
  "Remove account": "അക്കൗണ്ട് നീക്കുക",
  "Name is required": "പേര് നൽകുക",
  "Academic year": "അധ്യയന വർഷം",
  "Move a class to the next one": "ക്ലാസ് അടുത്തതിലേക്ക് മാറ്റാം",
  "Promotion history": "കഴിഞ്ഞ പ്രൊമോഷനുകൾ",
  "No recent batches. New ones can be undone here.": "പ്രൊമോഷനുകളില്ല. പുതിയത് ഇവിടെ പഴയപടിയാക്കാം.",
  "New": "പുതിയത്",
  "Year end": "വർഷാവസാനം",
  "1. Full year archive": "1. വർഷത്തിന്റെ ബാക്കപ്പ്",
  "Download this first": "ആദ്യം ഇത് ഡൗൺലോഡ് ചെയ്യുക",
  "2. Purge old logs": "2. പഴയ ഹാജർ മായ്ക്കുക",
  "Purge old logs": "പഴയ ഹാജർ മായ്ക്കുക",
  "Locked until archived": "ബാക്കപ്പ് എടുത്താൽ തുറക്കും",
  "Ready": "തയ്യാർ",
  "Archive viewer": "പഴയ വർഷങ്ങൾ",
  "Open old years": "ബാക്കപ്പ് ഫയൽ തുറക്കാം",
  "Export CSV (Excel)": "CSV ഡൗൺലോഡ് (Excel)",
  "Alumni/TC": "പഠിച്ചിറങ്ങിയവർ",
  "Backup": "ബാക്കപ്പ്",
  "Full database, JSON": "മുഴുവൻ വിവരങ്ങളും",
  "Replace data from a file": "ഫയലിൽ നിന്ന് തിരിച്ചെടുക്കാം",
  "Removes attendance records": "ഹാജർ മുഴുവൻ മായും",
  "Erases everything": "എല്ലാം മായും",
  "Restore Backup": "റീസ്റ്റോർ ചെയ്യുക",
  "Current data will be replaced by the backup file.": "ഇപ്പോഴുള്ള വിവരങ്ങൾക്ക് പകരം ബാക്കപ്പ് ഫയലിലേത് വരും.",
  "All attendance records will be deleted. Export a backup first.": "ഹാജർ മുഴുവൻ മായും. ആദ്യം ബാക്കപ്പ് എടുക്കുക.",
  "All app data will be erased. This cannot be undone.": "ആപ്പിലെ എല്ലാം മായും. തിരിച്ചെടുക്കാനാകില്ല.",
  "Old attendance logs will be deleted. Check that your archive file opens first.": "പഴയ ഹാജർ മായും. ബാക്കപ്പ് ഫയൽ തുറക്കുന്നുണ്ടെന്ന് ആദ്യം നോക്കുക.",
  "Type this word to confirm:": "ഉറപ്പാക്കാൻ ഈ വാക്ക് ടൈപ്പ് ചെയ്യുക:",
  "Nothing was changed. The word did not match:": "ഒന്നും മാറ്റിയിട്ടില്ല. വാക്ക് ശരിയല്ല:",
  "No announcements yet": "അറിയിപ്പുകളില്ല",
  "No events yet": "പരിപാടികളില്ല",
  "Draft saved": "ഡ്രാഫ്റ്റ് സേവ് ചെയ്തു",
  "White": "വെള്ള",
  "Private": "സ്വകാര്യം",
  "ADMIN": "അഡ്മിൻ",

  // Timetable
  "Personal schedule": "സ്വന്തം ക്ലാസുകൾ",
  "Add class": "ക്ലാസ് ചേർക്കുക",
  "Edit class": "ക്ലാസ് തിരുത്തുക",
  "All classes": "എല്ലാ ക്ലാസും",
  "Next class": "അടുത്ത ക്ലാസ്",
  "Now": "ഇപ്പോൾ",
  "● Now": "● ഇപ്പോൾ",
  "All classes are over": "ക്ലാസുകൾ കഴിഞ്ഞു",
  "No classes in this timetable yet": "ടൈംടേബിളിൽ ഒന്നും ചേർത്തിട്ടില്ല",
  "Morning": "രാവിലെ",
  "Afternoon": "ഉച്ചയ്ക്ക് ശേഷം",
  "Start time": "തുടക്കം",
  "End time": "അവസാനം",
  "Room or note (optional)": "മുറി / കുറിപ്പ് (വേണമെങ്കിൽ)",
  "Select...": "തിരഞ്ഞെടുക്കുക",
  "End time must be after the start time": "അവസാന സമയം തുടക്കത്തിന് ശേഷമാകണം",
  // Student profile and form
  "Edit student": "വിദ്യാർത്ഥിയെ തിരുത്തുക",
  "Year (degree)": "വർഷം (ഡിഗ്രി)",
  "Year joined": "ചേർന്ന വർഷം",
  "Date of birth": "ജനനത്തീയതി",
  "Blood group": "രക്തഗ്രൂപ്പ്",
  "Contact": "ബന്ധപ്പെടാൻ",
  "Phone": "ഫോൺ",
  "PIN code": "പിൻകോഡ്",
  "Father's phone": "പിതാവിന്റെ ഫോൺ",
  "Mother's phone": "മാതാവിന്റെ ഫോൺ",
  "Guardian's job": "രക്ഷിതാവിന്റെ ജോലി",
  "Guardian name": "രക്ഷിതാവിന്റെ പേര്",
  "Guardian phone": "രക്ഷിതാവിന്റെ ഫോൺ",
  "Relationship to student": "വിദ്യാർത്ഥിയുമായുള്ള ബന്ധം",
  "Admission no.": "അഡ്മിഷൻ നമ്പർ",
  "Admission date": "അഡ്മിഷൻ തീയതി",
  "Previous college": "മുമ്പ് പഠിച്ച സ്ഥാപനം",
  "First remark (optional)": "ആദ്യ അഭിപ്രായം (നിർബന്ധമില്ല)",
  "Add photo": "ഫോട്ടോ ചേർക്കുക",
  "Edit profile": "പ്രൊഫൈൽ തിരുത്തുക",
  "Good attendance": "നല്ല ഹാജർ",
  "Needs care": "ശ്രദ്ധ വേണം",
  "Low attendance": "ഹാജർ കുറവ്",
  "From the attendance report": "ഹാജർ റിപ്പോർട്ടിൽ നിന്ന്",
  "No attendance yet": "ഇതുവരെ ഹാജർ എടുത്തിട്ടില്ല",
  "Add a phone number to use these": "ഇവ ഉപയോഗിക്കാൻ ഫോൺ നമ്പർ ചേർക്കുക",
  "Add the phone number and save": "ഫോൺ നമ്പർ ചേർത്ത് സേവ് ചെയ്യുക",
  "Student app access": "സ്റ്റുഡന്റ് ആപ്പ്",
  "The student can check and complete these details": "വിദ്യാർത്ഥിക്ക് ഈ വിവരങ്ങൾ നോക്കി പൂർത്തിയാക്കാം",
  "10 digits": "10 അക്കം",
  "House name, street": "വീട്ടുപേര്, സ്ഥലം",
  "Added Now": "ഇപ്പോൾ ചേർത്തത്",
};

const ML_SHORT_MONTHS = { Jan: 'ജനു', Feb: 'ഫെബ്രു', Mar: 'മാർച്ച്', Apr: 'ഏപ്രിൽ', May: 'മേയ്', Jun: 'ജൂൺ', Jul: 'ജൂലൈ', Aug: 'ഓഗ', Sep: 'സെപ്', Oct: 'ഒക്ടോ', Nov: 'നവം', Dec: 'ഡിസം' };

// Text that carries a number or a name, e.g. "12 Marked" or "Class Avg: 82%".
const APP_PATTERNS_ML = [
  [/^Enrolled in (.+) \(Roll #(.+)\)$/, '$1 ക്ലാസിൽ ചേർത്തു (റോൾ $2)'],
  [/^(\d+) of (\d+) present$/, '$2-ൽ $1 ഹാജർ'],
  [/^In (\d+) days$/, 'ഇനി $1 ദിവസം'],
  [/^(SUN|MON|TUES|WEDNES|THURS|FRI|SATUR)DAY$/, m => APP_PHRASES_ML[m[0] + m.slice(1).toLowerCase()]],
  [/^(?:Live Sync • )?(Sun|Mon|Tue|Wed|Thu|Fri|Sat), (?:(\d+) )?([A-Z][a-z]{2})(?: (\d+))?$/, (m, d, d1, mon, d2) => `${APP_PHRASES_ML[d]}, ${ML_SHORT_MONTHS[mon] || mon} ${d1 || d2}`],
  [/^([A-Z][a-z]{2}) (\d+), (\d{4})$/, (m, mon, d, y) => (ML_SHORT_MONTHS[mon] ? `${ML_SHORT_MONTHS[mon]} ${d}, ${y}` : m)],
  [/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)$/, m => ML_SHORT_MONTHS[m]],
  [/^(?:[A-Z][a-z]{2}(?:, | – ))+[A-Z][a-z]{2} \d{4}$/, m => m.replace(/[A-Z][a-z]{2}/g, mon => ML_SHORT_MONTHS[mon] || mon)],
  [/^Year (\d{4})$/, 'വർഷം $1'],
  [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/, (m, mon, y) => `${APP_PHRASES_ML[mon]} ${y}`],
  [/^All time: (\d+) sessions? · (\d+) days?$/, 'ആകെ: $1 ക്ലാസ് · $2 ദിവസം'],
  [/^of (\d+)$/, '/ $1'],
  [/^(\d+) periods? (?:is|are) not marked yet$/, '$1 പീരിയഡ് ഇനിയും എടുക്കാനുണ്ട്'],
  [/^(\d+) of (\d+) periods marked$/, '$2-ൽ $1 പീരിയഡ് എടുത്തു'],
  [/^(\d+) periods? marked$/, '$1 പീരിയഡ് എടുത്തു'],
  [/^Show all (\d+)$/, 'എല്ലാം കാണിക്കുക ($1)'],
  [/^Counted from (.+), when the timetable was added$/, '$1 മുതലുള്ള കണക്ക് (ടൈംടേബിൾ ചേർത്ത ദിവസം)'],
  [/^(\d+) months (\d{4})$/, '$1 മാസം, $2'],
  [/^Show (\d+) months$/, '$1 മാസം കാണിക്കുക'],
  [/^Month by month, (\d{4})$/, 'ഓരോ മാസവും, $1'],
  [/^By: (.+)$/, 'എടുത്തത്: $1'],
  [/^(\d+)\/(\d+) Present \((.+)\)$/, '$2-ൽ $1 ഹാജർ ($3)'],
  [/^(\w+day)'s Schedule \((\d+) Class(?:es)?\)$/, (m, d, n) => `${APP_PHRASES_ML[d] || d} (${n} ക്ലാസ്)`],
  [/^(\d+) (student|teacher|class|subject)(?:e?s)?$/, (m, n, what) => `${n} ${{ student: 'വിദ്യാർത്ഥികൾ', teacher: 'അധ്യാപകർ', class: 'ക്ലാസ്', subject: 'വിഷയം' }[what]}`],
  [/^(\d+) waiting for approval$/, 'അനുമതി കാത്ത് $1'],
  [/^Reject (.+)\?$/, '$1: നിരസിക്കണോ?'],
  [/^\+(\d+) more$/, '+$1 കൂടി'],
  [/^Roll (\d+)$/, 'റോൾ $1'],
  [/^ID (\d+)$/, 'ഐഡി $1'],
  [/^Roll (\S*) · ID (\S+)$/, 'റോൾ $1 · ഐഡി $2'],
  [/^TOTAL: (\d+)$/, 'ആകെ: $1'],
  [/^Teacher: (.+)$/, (m, name) => `ടീച്ചർ: ${name === 'Not Assigned' ? 'ഇല്ല' : name}`],
  [/^(.+) CLASS TEACHER$/i, '$1 ക്ലാസ് ടീച്ചർ'],
  [/^· (\d+) attendance logs$/, '· $1 ഹാജർ'],
  [/^(\d+) Alumni · (\d+) TC$/, 'പഠിച്ചിറങ്ങിയവർ $1 · TC $2'],
  [/^(\d+) min$/, '$1 മിനിറ്റ്'],
  [/^(?:(\d+)h ?)?(?:(\d+)m )?free$/, (m, h, min) => `${[h && `${h} മണിക്കൂർ`, min && `${min} മിനിറ്റ്`].filter(Boolean).join(' ')} ഒഴിവ്`],
  [/^till (.+)$/, '$1 വരെ'],
  [/^Downloaded · (.+)$/, 'ഡൗൺലോഡ് ചെയ്തു · $1'],
  [/^(.+) · Roll: (\S+)$/, '$1 · റോൾ: $2'],
  [/^Report \((\d+)\)$/, 'റിപ്പോർട്ട് ($1)'],
  [/^Edit (?:Teacher|Student): (.+)$/, 'തിരുത്തുക: $1'],
  [/^There are no pending student submissions .+$/, 'പരിശോധിക്കാൻ ഒന്നുമില്ല. മുകളിലെ ലിങ്ക് വിദ്യാർത്ഥികൾക്ക് അയയ്ക്കാം.'],
  [/^Academic Year (\d{4}.*)$/, 'അധ്യയന വർഷം $1'],
  [/^(Good Morning|Good Afternoon|Good Evening), (.+)$/, (m, g, who) => `${APP_PHRASES_ML[g]}, ${who === 'Welcome' ? 'സ്വാഗതം' : who}`],
  [/^(\d+ \/ \d+) Marked$/, '$1 എടുത്തു'],
  [/^(\d+) Marked$/, '$1 എടുത്തു'],
  [/^(\d+) In$/, '$1 ഹാജർ'],
  [/^(\d+) Out$/, '$1 ഇല്ല'],
  [/^(\d+) Pending$/, '$1 ബാക്കി'],
  [/^(\d+) Updates?$/, '$1 അറിയിപ്പ്'],
  [/^(\d+) Found$/, '$1 എണ്ണം'],
  [/^(\d+) scheduled class(?:es)?$/, '$1 ക്ലാസ്'],
  [/^(\d+) students?$/i, '$1 പേർ'],
  [/^(\d+) of (\d+) sessions$/, '$2-ൽ $1 ക്ലാസ്'],
  [/^(\d+) of (\d+) (?:recorded )?sessions attended$/, '$2-ൽ $1 ക്ലാസിൽ ഹാജർ'],
  [/^(\d+ \/ \d+) Sessions$/, '$1 ക്ലാസ്'],
  [/^Class Avg: No data$/, 'ക്ലാസ് ശരാശരി: ഇല്ല'],
  [/^Class Avg: (.+)$/, 'ക്ലാസ് ശരാശരി: $1'],
  [/^Attendance Logs - (.+)$/, 'ഹാജർ വിവരം - $1'],
  [/^Roll #(\S+) · ID: (.+)$/, 'റോൾ #$1 · ഐഡി: $2'],
  [/^ID: (.+) • Roll: (.+)$/, 'ഐഡി: $1 • റോൾ: $2'],
  [/^Member since (.+)$/, 'അംഗമായത്: $1'],
  [/^Posted by: (.+)$/, 'നൽകിയത്: $1'],
  [/^Marked Sessions \((?:Today: )?(.+)\)$/, 'ഹാജർ എടുത്തവ ($1)'],
  [/^(Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday)(?:'s)? Schedule$/, (m, d) => `${APP_PHRASES_ML[d]} - ക്ലാസുകൾ`],
  [/^(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})$/, (m, mon, y) => `${APP_PHRASES_ML[mon]} ${y}`],
  [/^(?:Are you sure you want to delete|Delete(?: private)?(?: subject| class| student)?) "(.+)"(?: \(ID: (.+)\))?\?(?: This cannot be undone\.)?$/, (m, name, id) => `"${name}"${id ? ` (ഐഡി: ${id})` : ''} ഡിലീറ്റ് ചെയ്യട്ടെ?`],
  [/^Attendance for (.+) on (\S+) is not saved\. Leave without saving\?$/, '$1 ($2) ഹാജർ സേവ് ചെയ്തിട്ടില്ല. സേവ് ചെയ്യാതെ പോകട്ടെ?'],
  [/^(?:Failed|Error)[^:]*: (.+)$/, 'പിശക്: $1']
];

function translatePhraseML(text) {
  const direct = APP_PHRASES_ML[text];
  if (direct) return direct;
  // Same phrase with trailing punctuation: "Class *", "Status:", "Photo uploaded successfully!"
  const m = text.match(/^(.+?)(\s*\*|:|!|\.)$/);
  if (m && APP_PHRASES_ML[m[1]]) {
    return APP_PHRASES_ML[m[1]] + (m[2] === '!' || m[2] === '.' ? '' : m[2]);
  }
  if (text.length > 220) return '';
  for (const [re, out] of APP_PATTERNS_ML) {
    if (re.test(text)) return text.replace(re, out);
  }
  return '';
}

// Dynamic Reverse Lookup for 100% Reliable ML -> EN Switching
const APP_PHRASES_EN = {};
for (const [enKey, mlVal] of Object.entries(APP_PHRASES_ML)) {
  // Several English texts can share one Malayalam text; the first one listed wins
  if (mlVal && typeof mlVal === 'string' && !APP_PHRASES_EN[mlVal.trim()]) {
    APP_PHRASES_EN[mlVal.trim()] = enKey.trim();
  }
}

let currentAppLanguage = 'en';
let i18nObserver = null;

// Printed records, the English guide and the PDF guide keep their own language
const I18N_SKIP = '[data-i18n], .sp-raw, #sp-printable-id-card, .att-name b, .att-photo, .rep-name, .msg-bubble p, .msg-from b, .brd-lead h2, .brd-lead p, #view-home, #home-sheet:not(.ls-sheet), textarea, #tlog-name, #guide-content-en, #guide-content-ml, #printable-student-cards, [id$="-print-sheet"], [class*="gpdf-"]';

function getAppLanguage() {
  try {
    const saved = localStorage.getItem('app_language');
    if (saved && (saved === 'en' || saved === 'ml')) {
      return saved;
    }
  } catch (_) {}
  return 'en';
}

function t(key, fallback = '') {
  const langDict = APP_TRANSLATIONS[currentAppLanguage] || APP_TRANSLATIONS['en'];
  if (langDict && langDict[key] !== undefined) {
    return langDict[key];
  }
  const fallbackDict = APP_TRANSLATIONS['en'];
  if (fallbackDict && fallbackDict[key] !== undefined) {
    return fallbackDict[key];
  }
  return fallback || key;
}

function tPhrase(phrase) {
  if (!phrase) return phrase;
  const trimmed = String(phrase).trim();
  if (currentAppLanguage === 'ml') {
    return translatePhraseML(trimmed) || phrase;
  } else {
    return APP_PHRASES_EN[trimmed] || phrase;
  }
}

// TreeWalker: Walks text nodes in DOM to translate static text elements cleanly
function walkAndTranslateDOM(rootNode, lang) {
  if (!rootNode) return;

  const walker = document.createTreeWalker(
    rootNode,
    NodeFilter.SHOW_TEXT,
    {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        const parentTag = parent.tagName.toLowerCase();
        if (parentTag === 'script' || parentTag === 'style' || parentTag === 'svg' || parentTag === 'path' || parentTag === 'noscript') {
          return NodeFilter.FILTER_REJECT;
        }
        if (parent.closest && parent.closest(I18N_SKIP)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    }
  );

  const textNodes = [];
  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  for (const node of textNodes) {
    const raw = node.nodeValue;
    const trimmed = raw.trim();

    if (lang === 'ml') {
      const translated = translatePhraseML(trimmed);
      if (translated) {
        // <option> without a value attribute submits its text, so pin the English value first
        const option = node.parentElement;
        if (option.tagName === 'OPTION' && !option.hasAttribute('value')) option.setAttribute('value', trimmed);
        node._origText = raw;
        const leading = raw.match(/^\s*/)[0];
        const trailing = raw.match(/\s*$/)[0];
        node.nodeValue = leading + translated + trailing;
        node._mlText = node.nodeValue;
      }
    } else {
      // Switching back to English
      if (node._origText && node.nodeValue === node._mlText) {
        node.nodeValue = node._origText;
        delete node._origText;
        delete node._mlText;
      } else if (APP_PHRASES_EN[trimmed]) {
        const leading = raw.match(/^\s*/)[0];
        const trailing = raw.match(/\s*$/)[0];
        node.nodeValue = leading + APP_PHRASES_EN[trimmed] + trailing;
      }
    }
  }

  // Handle placeholders
  rootNode.querySelectorAll?.('input[placeholder], textarea[placeholder]').forEach(el => {
    const ph = el.getAttribute('placeholder');
    if (!ph) return;
    const trimmed = ph.trim();
    if (lang === 'ml') {
      const translated = translatePhraseML(trimmed);
      if (translated) {
        el.dataset.i18nOrigPlaceholder = ph;
        el.setAttribute('placeholder', translated);
      }
    } else {
      if (el.dataset.i18nOrigPlaceholder) {
        el.setAttribute('placeholder', el.dataset.i18nOrigPlaceholder);
        delete el.dataset.i18nOrigPlaceholder;
      } else if (APP_PHRASES_EN[trimmed]) {
        el.setAttribute('placeholder', APP_PHRASES_EN[trimmed]);
      }
    }
  });

  // Handle titles
  rootNode.querySelectorAll?.('[title]').forEach(el => {
    const title = el.getAttribute('title');
    if (!title) return;
    const trimmed = title.trim();
    if (lang === 'ml') {
      const translated = translatePhraseML(trimmed);
      if (translated) {
        el.dataset.i18nOrigTitle = title;
        el.setAttribute('title', translated);
      }
    } else {
      if (el.dataset.i18nOrigTitle) {
        el.setAttribute('title', el.dataset.i18nOrigTitle);
        delete el.dataset.i18nOrigTitle;
      } else if (APP_PHRASES_EN[trimmed]) {
        el.setAttribute('title', APP_PHRASES_EN[trimmed]);
      }
    }
  });
}

function applyTranslations(lang) {
  if (lang !== 'en' && lang !== 'ml') lang = 'en';
  currentAppLanguage = lang;
  try {
    localStorage.setItem('app_language', lang);
  } catch (_) {}

  document.documentElement.lang = lang;
  if (lang === 'ml') {
    document.documentElement.classList.add('font-malayalam');
  } else {
    document.documentElement.classList.remove('font-malayalam');
  }

  // 1. Update elements with explicit data-i18n
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    if (key && (APP_TRANSLATIONS[lang]?.[key] !== undefined || APP_TRANSLATIONS['en']?.[key] !== undefined)) {
      el.textContent = t(key);
    }
  });

  // 2. Update elements with data-i18n-placeholder
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (key) {
      el.setAttribute('placeholder', t(key));
    }
  });

  // 3. Update elements with data-i18n-title
  document.querySelectorAll('[data-i18n-title]').forEach(el => {
    const key = el.getAttribute('data-i18n-title');
    if (key) {
      el.setAttribute('title', t(key));
    }
  });

  // 4. Translate full DOM text nodes & instructions
  if (document.body) {
    walkAndTranslateDOM(document.body, lang);
  }

  // 5. Language buttons in Profile -> Settings
  ['en', 'ml'].forEach(l => document.getElementById(`lang-btn-${l}`)?.setAttribute('aria-pressed', String(l === lang)));

  // 6. Update modal active indicators
  updateLanguageModalUI(lang);

  // 8. Immediately refresh dashboard status in new language without flicker
  if (typeof updateProfileDashboardKPIs === 'function') {
    try { updateProfileDashboardKPIs(); } catch(_) {}
  }
}

function updateLanguageModalUI(lang) {
  const cardEn = document.getElementById('lang-card-en');
  const cardMl = document.getElementById('lang-card-ml');
  const checkEn = document.getElementById('lang-check-en');
  const checkMl = document.getElementById('lang-check-ml');

  if (cardEn && checkEn && cardMl && checkMl) {
    if (lang === 'ml') {
      cardEn.className = "touch-btn w-full p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] hover:bg-[var(--bg-page)]/50 flex items-center justify-between transition active:scale-98 group text-left";
      checkEn.className = "w-6 h-6 rounded-full border-2 border-[var(--border-color)] flex items-center justify-center text-transparent text-xs";
      checkEn.innerHTML = "";

      cardMl.className = "touch-btn w-full p-3.5 rounded-2xl border-2 border-violet-500 bg-violet-500/10 flex items-center justify-between transition active:scale-98 group text-left shadow-xs";
      checkMl.className = "w-6 h-6 rounded-full bg-violet-600 text-white flex items-center justify-center font-black text-xs shadow-xs";
      checkMl.innerHTML = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    } else {
      cardEn.className = "touch-btn w-full p-3.5 rounded-2xl border-2 border-violet-500 bg-violet-500/10 flex items-center justify-between transition active:scale-98 group text-left shadow-xs";
      checkEn.className = "w-6 h-6 rounded-full bg-violet-600 text-white flex items-center justify-center font-black text-xs shadow-xs";
      checkEn.innerHTML = '<svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>';

      cardMl.className = "touch-btn w-full p-3.5 rounded-2xl border border-[var(--border-color)] bg-[var(--card-bg)] hover:bg-[var(--bg-page)]/50 flex items-center justify-between transition active:scale-98 group text-left";
      checkMl.className = "w-6 h-6 rounded-full border-2 border-[var(--border-color)] flex items-center justify-center text-transparent text-xs";
      checkMl.innerHTML = "";
    }
  }
}

function setAppLanguage(lang) {
  if (lang !== 'en' && lang !== 'ml') lang = 'en';
  applyTranslations(lang);
  const toastMsg = lang === 'ml' ? t('lang_changed_toast') : 'Language changed to English';
  if (typeof showToast === 'function') {
    showToast(toastMsg);
  }
}

function toggleAppLanguage() {
  const current = getAppLanguage();
  const next = current === 'ml' ? 'en' : 'ml';
  setAppLanguage(next);
  return next;
}

// Observer to re-apply translations when dynamic content is inserted
function setupI18nObserver() {
  if (i18nObserver || typeof MutationObserver === 'undefined') return;

  let timeout = null;
  i18nObserver = new MutationObserver(() => {
    if (currentAppLanguage === 'ml') {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => {
        walkAndTranslateDOM(document.body, 'ml');
      }, 80);
    }
  });

  if (document.body && typeof i18nObserver.observe === 'function') {
    i18nObserver.observe(document.body, { childList: true, subtree: true });
  }
}

function initI18n() {
  const lang = getAppLanguage();
  applyTranslations(lang);
  setupI18nObserver();
}

// Global window exposure
if (typeof window !== 'undefined') {
  window.setAppLanguage = setAppLanguage;
  window.toggleAppLanguage = toggleAppLanguage;
  window.getAppLanguage = getAppLanguage;
  window.applyTranslations = applyTranslations;
  window.t = t;
  window.tPhrase = tPhrase;
}

// Auto-run on DOM ready
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n);
  } else {
    initI18n();
  }
}
