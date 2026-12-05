const { getDB } = require('../config/db');

const Message = {
    create: async ({ sender_id, receiver_id, body, image }) => {
        const db = getDB();
        const result = await db.run(
            'INSERT INTO chat_messages (sender_id, receiver_id, body, image) VALUES (?, ?, ?, ?)',
            [sender_id, receiver_id, body, image || null]
        );
        return result.lastID;
    },

    getConversation: async (userA, userB, limit = 200) => {
        const db = getDB();
        const messages = await db.all(
            `SELECT * FROM chat_messages
             WHERE (sender_id = ? AND receiver_id = ?) OR (sender_id = ? AND receiver_id = ?)
             ORDER BY created_at ASC
             LIMIT ?`,
            [userA, userB, userB, userA, limit]
        );
        return messages;
    }
};

module.exports = Message;
