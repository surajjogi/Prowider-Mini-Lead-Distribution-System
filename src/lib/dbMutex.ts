import mongoose from "mongoose";

const lockSchema = new mongoose.Schema({
  _id: String,
  lockedAt: { type: Date, default: Date.now },
});

const Lock = mongoose.models.Lock || mongoose.model("Lock", lockSchema);

export async function acquireDbLock(lockName: String, maxWaitMs: 10000) {
  const startTime = Date.now();
  while (true) {
    try {
    //lock 
      await Lock.create({ _id: lockName, lockedAt: new Date() });
      return; 
    } catch (error: any) {
      if (error.code !== 11000) {
        throw error; 
      }
    }
     if (Date.now() - startTime > maxWaitMs) {
        throw new Error('Timeout waiting for database lock');
      }
     //wait 50ms after retry
      await new Promise(resolve => setTimeout(resolve, 50));
  }

}


export async function releaseDbLock(lockName: string) {
  try {
    await Lock.deleteOne({ _id: lockName });
  } catch (error) {
    console.error(`Failed to release lock ${lockName}:`, error);
  }
}