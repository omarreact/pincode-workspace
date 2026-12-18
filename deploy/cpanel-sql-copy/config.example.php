<?php
// Copy this file to config.php in the same folder and fill it in. Keep the folder OUTSIDE public_html.
// config.php holds a token and a database password: never commit it, never put it under public_html.
return [
    // The workspace export address.
    'export_url' => 'https://team.pincodeit.com/api/export/mysql',
    // A read-only dashboard token made by a Super Admin in the workspace (Settings, Dashboard tokens).
    // Tokens last at most 90 days: make a new one before it expires. The cron e-mail tells you when it has.
    'token' => 'pcd_paste_the_token_here',
    // The MariaDB database and user made in cPanel > Manage My Databases (user needs ALL PRIVILEGES on it).
    'db_host' => 'localhost',
    'db_name' => 'akogsfas_workspace',
    'db_user' => 'akogsfas_wscopy',
    'db_pass' => 'the database user password',
    // How many days of .sql.gz files to keep in backups/.
    'keep_days' => 14,
];
