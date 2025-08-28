const multer = require('multer');
const path = require('path');
const fs = require('fs');

// 确保目录存在
const uploadDir = path.join(__dirname, '..', 'uploads', 'resumes');
fs.mkdirSync(uploadDir, { recursive: true });

// 配置存储
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);  // 使用绝对路径
  },
  filename: function (req, file, cb) {
    // 保持原始文件名，但添加安全检查
    const originalName = file.originalname;
    
    // 安全检查：移除路径遍历字符
    const safeName = originalName.replace(/[\/\\]/g, '_');
    
    // 安全检查：限制文件名长度
    const maxLength = 100;
    const finalName = safeName.length > maxLength ? 
      safeName.substring(0, maxLength) + safeName.substring(safeName.lastIndexOf('.')) : 
      safeName;
    
    cb(null, finalName);
  }
});

// 文件过滤器
const fileFilter = (req, file, cb) => {







  // 调试信息
  console.log('=== 文件上传中间件调试 ===');
  console.log('文件信息:', {
    originalname: file.originalname,
    mimetype: file.mimetype,
    size: file.size
  });
  
  // 允许的文件类型
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ];
  
  // 也允许通过文件扩展名验证
  const fileName = file.originalname.toLowerCase();
  const allowedExtensions = ['.pdf', '.doc', '.docx', '.txt'];
  const hasValidExtension = allowedExtensions.some(ext => fileName.endsWith(ext));
  
  if (allowedTypes.includes(file.mimetype) || hasValidExtension) {
    console.log('✅ 文件类型验证通过');
    cb(null, true);
  } else {
    console.log('❌ 文件类型验证失败');
    cb(new Error('不支持的文件类型。只允许 PDF, DOC, DOCX, TXT 文件。'), false);
  }
};

// 创建 multer 实例
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB 限制
  }
});

module.exports = { upload };
