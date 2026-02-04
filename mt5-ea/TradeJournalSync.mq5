//+------------------------------------------------------------------+
//|                                           TradeJournalSync.mq5  |
//|                            MT5 Trade Journal — Expert Advisor   |
//|                     Secure Trade Sync to Journal Backend        |
//+------------------------------------------------------------------+
#property copyright "Trade Journal"
#property link      "https://yourdomain.com"
#property version   "1.10"
#property strict

//+------------------------------------------------------------------+
//| USER-SPECIFIC INPUTS (Compiled per user)                        |
//+------------------------------------------------------------------+
input string USER_ID       = "user_abc123";           // User ID
input string API_SECRET    = "sk_live_xyz789";        // API Secret (HMAC key)
input string API_URL       = "https://yourdomain.com/api/mt5/webhook"; // Backend URL
input string PLAN_TIER     = "Tier 1";                // Subscription tier
input int    FLUSH_INTERVAL = 5;                       // Batch send interval (seconds)

//+------------------------------------------------------------------+
//| CONSTANTS                                                        |
//+------------------------------------------------------------------+
#define MAX_QUEUE 100
#define QUEUE_FILE "trade_queue.txt"

//+------------------------------------------------------------------+
//| GLOBAL VARIABLES                                                 |
//+------------------------------------------------------------------+
string g_tradeQueue[];
ulong  g_ticketQueue[];
int    g_queueSize = 0;
string g_accountId;
string g_brokerName;

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
{
   // Resize arrays
   ArrayResize(g_tradeQueue, MAX_QUEUE);
   ArrayResize(g_ticketQueue, MAX_QUEUE);
   
   // Get account info
   g_accountId = IntegerToString(AccountInfoInteger(ACCOUNT_LOGIN));
   g_brokerName = AccountInfoString(ACCOUNT_COMPANY);
   
   // Set timer for batch sending
   EventSetTimer(FLUSH_INTERVAL);
   
   // Restore any pending trades from file backup
   RestoreFromFile();
   
   Print("✅ Trade Journal EA initialized");
   Print("   User ID: ", USER_ID);
   Print("   Account: ", g_accountId);
   Print("   Broker: ", g_brokerName);
   Print("   Flush Interval: ", FLUSH_INTERVAL, " seconds"); // Corrected comma
   
   return(INIT_SUCCEEDED);
}

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
{
   EventKillTimer();
   
   // Save any pending trades to file
   if(g_queueSize > 0)
   {
      SaveToFile();
      Print("⚠️ EA stopped with ", g_queueSize, " pending trades - saved to file");
   }
}

//+------------------------------------------------------------------+
//| Trade transaction handler - Captures new deals instantly        |
//+------------------------------------------------------------------+
void OnTradeTransaction(const MqlTradeTransaction& trans,
                        const MqlTradeRequest& request,
                        const MqlTradeResult& result)
{
   // Only process completed deals
   if(trans.type != TRADE_TRANSACTION_DEAL_ADD)
      return;
   
   ulong ticket = trans.deal;
   
   // Skip if already in queue (prevent duplicates)
   for(int i = 0; i < g_queueSize; i++)
   {
      if(g_ticketQueue[i] == ticket)
         return;
   }
   
   // Convert deal to JSON
   string json = NormalizeDeal(ticket);
   
   if(json != "")
   {
      QueuePush(ticket, json);
      Print("📥 Trade captured: Ticket #", ticket); // Corrected comma
   }
}

//+------------------------------------------------------------------+
//| Timer function - Batch sends trades                             |
//+------------------------------------------------------------------+
void OnTimer()
{
   if(g_queueSize == 0)
      return;
   
   Print("📤 Sending batch of ", g_queueSize, " trades..."); // Corrected comma
   
   // Build payload
   string payload = BuildPayload();
   
   // Generate HMAC signature
   string signature = GenerateHMAC(API_SECRET, payload);
   
   // Send to backend
   bool success = SendToBackend(payload, signature);
   
   if(success)
   {
      Print("✅ Successfully synced ", g_queueSize, " trades"); // Corrected comma
      ClearQueue();
      DeleteBackupFile();
   }
   else
   {
      Print("❌ Failed to sync trades - will retry next interval");
      SaveToFile(); // Backup for crash recovery
   }
}

//+------------------------------------------------------------------+
//| Convert MT5 deal to JSON format                                  |
//+------------------------------------------------------------------+
string NormalizeDeal(ulong ticket)
{
   // Select deal from history
   if(!HistoryDealSelect(ticket))
   {
      Print("⚠️ Could not select deal: ", ticket); // Corrected comma
      return "";
   }
   
   // Extract deal properties
   string symbol = HistoryDealGetString(ticket, DEAL_SYMBOL);
   long type = HistoryDealGetInteger(ticket, DEAL_TYPE);
   double volume = HistoryDealGetDouble(ticket, DEAL_VOLUME);
   double price = HistoryDealGetDouble(ticket, DEAL_PRICE);
   double profit = HistoryDealGetDouble(ticket, DEAL_PROFIT);
   datetime time = (datetime)HistoryDealGetInteger(ticket, DEAL_TIME);
   
   // Build JSON string
   string json = StringFormat(
      "{\"ticket\":%I64u,\"symbol\":\"%s\",\"type\":%d,\"volume\":%.2f,\"price\":%.5f,\"profit\":%.2f,\"time\":%d}",
      ticket, symbol, (int)type, volume, price, profit, (int)time
   );
   
   return json;
}

//+------------------------------------------------------------------+
//| Add trade to memory queue                                        |
//+------------------------------------------------------------------+
void QueuePush(ulong ticket, string json)
{
   if(g_queueSize >= MAX_QUEUE)
   {
      // Queue full - force send current batch
      Print("⚠️ Queue full - forcing batch send");
      OnTimer();
   }
   
   if(g_queueSize < MAX_QUEUE)
   {
      g_ticketQueue[g_queueSize] = ticket;
      g_tradeQueue[g_queueSize] = json;
      g_queueSize++;
      
      // Backup to file immediately
      SaveToFile();
   }
}

//+------------------------------------------------------------------+
//| Clear the queue after successful send                            |
//+------------------------------------------------------------------+
void ClearQueue()
{
   g_queueSize = 0;
   ArrayFill(g_ticketQueue, 0, MAX_QUEUE, 0);
}

//+------------------------------------------------------------------+
//| Build JSON payload for backend                                   |
//+------------------------------------------------------------------+
string BuildPayload()
{
   // Build events array
   string events = "";
   for(int i = 0; i < g_queueSize; i++)
   {
      if(i > 0) events += ",";
      events += g_tradeQueue[i];
   }
   
   // Build full payload
   string payload = StringFormat(
      "{\"user_id\":\"%s\",\"plan_tier\":\"%s\",\"account\":\"%s\",\"broker\":\"%s\",\"events\":[%s]}",
      USER_ID, PLAN_TIER, g_accountId, g_brokerName, events
   );
   
   return payload;
}

//+------------------------------------------------------------------+
//| Generate HMAC-SHA256 signature (Manual Construction)             |
//+------------------------------------------------------------------+
string GenerateHMAC(string secret, string data)
{
   uchar key[];
   uchar req[];
   StringToCharArray(secret, key, 0, StringLen(secret));
   StringToCharArray(data, req, 0, StringLen(data));
   
   uchar result[];
   HMAC_SHA256(key, req, result);
   
   return ArrayToHex(result);
}

//+------------------------------------------------------------------+
//| Manual HMAC-SHA256 Implementation for MQL5                       |
//+------------------------------------------------------------------+
void HMAC_SHA256(const uchar &key[], const uchar &data[], uchar &result[])
{
   uchar k_ipad[64];
   uchar k_opad[64];
   uchar tk[32];
   uchar tempKey[]; // Use separate array for key manipulations
   int key_len = ArraySize(key);
   
   // 1. Prepare key
   if(key_len > 64)
   {
      uchar emptyKey[]; // CryptEncode needs a key arg even if unused for SHA256
      CryptEncode(CRYPT_HASH_SHA256, key, emptyKey, tempKey);
      ArrayCopy(tk, tempKey, 0, 0, 32);
      key_len = 32;
   }
   else
   {
      ArrayCopy(tk, key, 0, 0, key_len);
   }

   // 2. Initialize pads
   ArrayFill(k_ipad, 0, 64, 0x36);
   ArrayFill(k_opad, 0, 64, 0x5c);

   // 3. XOR key with pads
   for(int i = 0; i < key_len; i++)
   {
      k_ipad[i] ^= tk[i];
      k_opad[i] ^= tk[i];
   }

   // 4. Inner Hash: SHA256(k_ipad + data)
   uchar inner_data[];
   int data_len = ArraySize(data);
   ArrayResize(inner_data, 64 + data_len);
   ArrayCopy(inner_data, k_ipad, 0, 0, 64);
   ArrayCopy(inner_data, data, 64, 0, data_len);
   
   uchar inner_hash[];
   uchar emptyKey[];
   CryptEncode(CRYPT_HASH_SHA256, inner_data, emptyKey, inner_hash);

   // 5. Outer Hash: SHA256(k_opad + inner_hash)
   uchar outer_data[];
   ArrayResize(outer_data, 64 + 32); // SHA256 output is 32 bytes
   ArrayCopy(outer_data, k_opad, 0, 0, 64);
   ArrayCopy(outer_data, inner_hash, 64, 0, 32);
   
   CryptEncode(CRYPT_HASH_SHA256, outer_data, emptyKey, result);
}

//+------------------------------------------------------------------+
//| Convert byte array to hex string                                 |
//+------------------------------------------------------------------+
string ArrayToHex(uchar &arr[])
{
   string hex = "";
   int size = ArraySize(arr);
   
   for(int i = 0; i < size; i++)
   {
      hex += StringFormat("%02x", arr[i]);
   }
   
   return hex;
}

//+------------------------------------------------------------------+
//| Send trades to backend via HTTPS                                 |
//+------------------------------------------------------------------+
bool SendToBackend(string payload, string signature)
{
   string headers = StringFormat(
      "Content-Type: application/json\r\nx-user-id: %s\r\nx-signature: %s",
      USER_ID, signature
   );
   
   char postData[];
   char result[];
   string resultHeaders;
   
   StringToCharArray(payload, postData, 0, StringLen(payload));
   
   // Reset error
   ResetLastError();
   
   int timeout = 10000; // 10 seconds
   int response = WebRequest(
      "POST",
      API_URL,
      headers,
      timeout,
      postData,
      result,
      resultHeaders
   );
   
   if(response == -1)
   {
      int error = GetLastError();
      Print("❌ WebRequest failed: Error ", error); // Corrected comma
      
      if(error == 4014)
         Print("   → Add URL to Tools → Options → Expert Advisors → Allow WebRequest");
      
      return false;
   }
   
   if(response == 200)
   {
      string responseStr = CharArrayToString(result);
      Print("✅ Server response: ", responseStr); // Corrected comma
      return true;
   }
   else
   {
      string responseStr = CharArrayToString(result);
      Print("❌ Server returned: ", response, " - ", responseStr); // Corrected comma
      return false;
   }
}

//+------------------------------------------------------------------+
//| Save queue to file (crash recovery)                              |
//+------------------------------------------------------------------+
void SaveToFile()
{
   if(g_queueSize == 0)
      return;
   
   int handle = FileOpen(QUEUE_FILE, FILE_WRITE | FILE_TXT | FILE_ANSI);
   
   if(handle == INVALID_HANDLE)
   {
      Print("⚠️ Could not save backup file");
      return;
   }
   
   for(int i = 0; i < g_queueSize; i++)
   {
      FileWriteString(handle, IntegerToString(g_ticketQueue[i]) + "|" + g_tradeQueue[i] + "\n");
   }
   
   FileClose(handle);
}

//+------------------------------------------------------------------+
//| Restore queue from file (after crash/restart)                    |
//+------------------------------------------------------------------+
void RestoreFromFile()
{
   if(!FileIsExist(QUEUE_FILE))
      return;
   
   int handle = FileOpen(QUEUE_FILE, FILE_READ | FILE_TXT | FILE_ANSI);
   
   if(handle == INVALID_HANDLE)
      return;
   
   Print("📂 Restoring pending trades from backup...");
   
   while(!FileIsEnding(handle) && g_queueSize < MAX_QUEUE)
   {
      string line = FileReadString(handle);
      
      if(StringLen(line) > 0)
      {
         int sep = StringFind(line, "|");
         if(sep > 0)
         {
            ulong ticket = (ulong)StringToInteger(StringSubstr(line, 0, sep));
            string json = StringSubstr(line, sep + 1);
            
            g_ticketQueue[g_queueSize] = ticket;
            g_tradeQueue[g_queueSize] = json;
            g_queueSize++;
         }
      }
   }
   
   FileClose(handle);
   
   if(g_queueSize > 0)
      Print("   ✅ Restored ", g_queueSize, " pending trades"); // Corrected comma
}

//+------------------------------------------------------------------+
//| Delete backup file after successful sync                         |
//+------------------------------------------------------------------+
void DeleteBackupFile()
{
   if(FileIsExist(QUEUE_FILE))
      FileDelete(QUEUE_FILE);
}
//+------------------------------------------------------------------+
