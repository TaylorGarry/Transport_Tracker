process.env.NODE_ENV = "test";
process.env.MONGO_URI ||= "mongodb://127.0.0.1:27017/transport_tracker_test";
process.env.TASK_MANAGER_MONGODB_URI ||= "mongodb://127.0.0.1:27017/task_manager_test";
process.env.JWT_SECRET ||= "test-only-jwt-secret";