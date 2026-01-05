import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc,
  doc,
  serverTimestamp,
  increment 
} from 'firebase/firestore';
import { db } from '../firebase';  

// Helper function to convert timestamp to milliseconds
const getTimestampMillis = (timestamp) => {
  if (!timestamp) return Date.now();
  
  // If it's a Firestore Timestamp object
  if (timestamp.toMillis && typeof timestamp.toMillis === 'function') {
    return timestamp.toMillis();
  }
  
  // If it's an ISO string
  if (typeof timestamp === 'string') {
    return new Date(timestamp).getTime();
  }
  
  // If it's already a number (milliseconds)
  if (typeof timestamp === 'number') {
    return timestamp;
  }
  
  // Fallback
  return Date.now();
};

export const chatService = {
  subscribeToConversations(callback) {
    const q = query(
      collection(db, 'conversations'),
      orderBy('timestamp', 'desc')
    );
    
    return onSnapshot(q, (snapshot) => {
      const conversations = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: getTimestampMillis(doc.data().timestamp)
      }));
      callback(conversations);
    });
  },

  subscribeToMessages(userId, callback) {
    const q = query(
      collection(db, 'conversations', userId, 'messages'),
      orderBy('timestamp', 'asc')
    );
    
    return onSnapshot(q, (snapshot) => {
      const messages = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        timestamp: getTimestampMillis(doc.data().timestamp)
      }));
      callback(messages);
    });
  },

  // Sends message from admin
  async sendAdminMessage(userId, messageText) {
    try {
      const messageTimestamp = new Date().toISOString();
      
      await addDoc(
        collection(db, 'conversations', userId, 'messages'),
        {
          senderId: 'admin',
          text: messageText,
          timestamp: messageTimestamp,
          isAdmin: true,
          read: false
        }
      );

      await updateDoc(doc(db, 'conversations', userId), {
        lastMessage: messageText,
        timestamp: messageTimestamp,
        unreadByAdmin: 0,
        unreadByUser: true
      });

      return { success: true };
    } catch (error) {
      console.error('Error sending message:', error);
      return { success: false, error };
    }
  },

  // Mark conversation as read
  async markAsRead(userId) {
    try {
      await updateDoc(doc(db, 'conversations', userId), {
        unreadByAdmin: 0
      });
    } catch (error) {
      console.error('Error marking as read:', error);
    }
  }
};