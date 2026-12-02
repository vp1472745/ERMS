import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import env from './config/env.js';
import errorHandler from './middlewares/error.middleware.js';

import authRoutes from './modules/auth/auth.routes.js';
import userRoutes from './modules/users/user.routes.js';
import categoryRoutes from './modules/categories/category.routes.js';
import assignmentRoutes from './modules/assignments/assignment.routes.js';
import submissionRoutes from './modules/submissions/submission.routes.js';
import productRoutes from './modules/products/product.routes.js';
import shortlistRoutes from './modules/shortlists/shortlist.routes.js';
import chatRoutes from './modules/chat/chat.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import reportRoutes from './modules/reports/report.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(
  cors({
    origin: env.clientUrls,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve locally uploaded images when Cloudinary is not configured
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'ERMS API is running' });
});

// Register module routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/submissions', submissionRoutes);
app.use('/api/products', productRoutes);
app.use('/api/shortlists', shortlistRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

app.use(errorHandler);

export default app;
