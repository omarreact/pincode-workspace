<?php
// Copy to /home/<cpanel-user>/pincode-storage/config.php (outside public_html), permissions 600.
// 'secret' must equal CPANEL_STORAGE_SECRET on Vercel. Never commit the real file.
return [
  'secret' => 'CHANGE-ME-64-hex-characters',
  'origins' => ['https://team.pincodeit.com'],
  'dir' => '/home/akogsfas/pincode-storage/files',
  'tmp' => '/home/akogsfas/pincode-storage/tmp',
  'max_bytes' => 524288000,
];
