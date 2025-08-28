// routes/upload.routes.js
const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const { upload } = require('../middleware/upload');
const { verifyToken, requireStudent, requireEmployer } = require('../middleware/auth.middleware');

// 学生登录后上传简历文件，返回可公开访问的URL
router.post('/resume', verifyToken, requireStudent, upload.single('resume'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, error: { message: 'No file uploaded' } });
  }
  const publicUrl = `/uploads/resumes/${req.file.filename}`;
  res.json({ success: true, data: { publicUrl } });
});

// 下载简历文件
router.get('/resume/:filename', verifyToken, requireEmployer, (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '../uploads/resumes', filename);
    
    // 检查文件是否存在
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: 'Resume file not found' });
    }
    
    // 设置响应头
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    
    // 发送文件
    res.sendFile(filePath);
  } catch (error) {
    console.error('Error downloading resume:', error);
    res.status(500).json({ message: 'Error downloading resume file' });
  }
});

module.exports = router;
