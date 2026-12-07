import { Router } from "express";
import sessionRoutes from "./sessionRoutes.js";
import courseRoutes from "./courseRoutes.js";
import doubtRoutes from "./doubtRoutes.js";
import answerRoutes from "./answerRoutes.js";
import notificationRoutes from "./notificationRoutes.js";

const api = Router();
api.use(sessionRoutes);
api.use(courseRoutes);
api.use(answerRoutes);
api.use(notificationRoutes);
api.use(doubtRoutes);
export default api;
