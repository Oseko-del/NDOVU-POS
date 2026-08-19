# NDOVU GAS AND ELECTRONICS POS - COMPREHENSIVE USER MANUAL

Welcome to the official manual for the **Ndovu POS System**. This document provides detailed instructions for every feature of the system, from basic sales to advanced inventory management and troubleshooting.

---

## 1. System Overview & Setup

### 1.1 Introduction
Ndovu POS is a high-performance, desktop-based management system designed specifically for Gas and Electronics retail. It features real-time inventory tracking, multi-channel payment processing, and automated delivery notifications.

### 1.2 Accessing the System
1. **Launch**: Click the "Ndovu POS" icon on your desktop.
2. **Login Screen**: 
   - Enter your **Username** and **Password**.
   - **Default Credentials**: `admin` / `admin123`.
   - Click **LOGIN** to proceed.
3. **Change Password**: *Immediately after your first login, go to Dashboard > Settings to update your credentials for security.*

---

## 2. The Point of Sale (POS) Workflow

The system is split into two primary sales environments: **Gas POS** and **Electronics**.

### 2.1 Starting a Sale
1. **Navigation**: From the Home screen, click the **GAS POS** button for cylinder-related sales or **ELECTRONICS** for devices/appliances.
2. **Browsing Products**: Products are displayed as cards with their Name, Size, and Retail Price.
3. **Adding to Cart**: 
   - Click any product card once to add 1 unit to the cart.
   - To add multiple units, click the card multiple times or adjust quantities in the cart (if applicable).

### 2.2 Managing the Cart
- The **Cart Sidebar** on the right shows all selected items.
- **Removing Items**: Click the **Remove** button next to an item to delete it from the current transaction.
- **Totals**: The sidebar shows a real-time calculation of the subtotal.

### 2.3 Checkout & Payment Details
Click the **CHECKOUT** button to open the Payment Modal. This is the most critical part of the transaction.

#### Step-by-Step Payment Entry:
1. **Customer Phone**: Enter the customer's mobile number (Required for deliveries).
2. **Payment Allocation**:
   - **Cash Amount**: Enter the amount paid in cash.
   - **M-Pesa Amount**: Enter the amount paid via M-Pesa.
   - **Equity Paybill**: Enter amount paid via Equity.
   - **NCBA Bank**: Enter amount paid via NCBA.
   - *Note: You can fill multiple fields for a **Split Payment** (e.g., 500 Cash + 1000 M-Pesa).*
3. **Total Check**: The "Total Entered" must match the "Total Due". If they don't match, the Confirm button will remain disabled.
4. **Delivery/Rider Selection**: 
   - If the customer needs delivery, select a **Rider** from the dropdown menu.
   - If it is a walk-in customer, you can leave this blank.
5. **Confirm Sale**: Click **CONFIRM PAYMENT** to finalize.

### 2.4 Printing Receipts
Once confirmed:
1. A system dialog will ask: "Sale Successful! Print Receipt?" 
2. Click **OK** to open the print preview.
3. A professional receipt will be generated including:
   - Shop Header & Contact.
   - Date & Time.
   - Itemized list with prices.
   - Payment breakdown (Cash/M-Pesa/etc).
   - "Thank You" footing.

---

## 3. Administrative Dashboard

The Dashboard is the "Brain" of the system where management tasks are performed. 

### 3.1 Reports (Daily Operations)
- **Today's Stats**: View a live summary of Total Sales, Cash collected, M-Pesa totals, and Bank deposits.
- **End-of-Day SMS**: Click **Trigger End-of-Day SMS Report** to send a summary to the owner (simulated for now).
- **Download PDF**: Click **Download PDF Report** to save a professional summary of the day's performance for your records.

### 3.2 Sales History
- View every transaction performed by the system.
- Search/Scroll through history to verify past sales.
- **Reprinting**: Use the **Print** button next to any past sale to generate a fresh receipt for a customer who lost theirs.

### 3.3 Stock (Inventory) Management
Managing your stock is vital for accurate reporting.

#### Adding a New Product:
1. Fill the **Add New Product** form on the left.
2. **Category**: Choose "Gas" or "Electronics".
3. **Size**: (For Gas) e.g., 6kg, 13kg.
4. **Qty**: Current physical count in store.
5. **Alert Lvl**: The minimum quantity before the system warns you (Default: 5).
6. **Retail Price**: Price for standard customers.
7. **Wholesale Price**: Price for bulk buyers.
8. Click **Add Product**.

#### Updating Existing Stock:
- The table on the right allows **Direct Editing**.
- Simply type the new Quantity, Retail Price, or Wholesale Price in the boxes.
- **Auto-Sync**: The system saves your changes automatically as you type (it will flash slightly when saved).
- **Deleting**: Click the red **Delete** text to permanently remove a product.

### 3.4 Rider Management
Keep your delivery team organized:
- **Add Rider**: Enter Name and Phone Number.
- **Active List**: View all riders available for selection in the POS.
- **Remove**: Click **Remove** for riders who no longer work with the shop.

### 3.5 System Settings
- Use this tab to update the **Admin Username** or **Admin Password**.
- *Security Tip: Use a strong password containing letters and numbers.*

---

## 4. Advanced Troubleshooting & FAQ

### 4.1 Login & Access Issues
- **Problem**: "Invalid Credentials" error.
  - **Check**: Ensure CAPS LOCK is off. Verify with the administrator if the password has been changed recently.
- **Problem**: Blank screen or "Error 403" / "Stock not showing".
  - **Context**: This usually happens if the system was left open for a very long time and the security session expired.
  - **Solution**: Click **LOGOUT** in the top-right corner and Log in again. This refreshes your security session and restores all data visibility.
- **Problem**: Blank screen after login.
  - **Solution**: The server might not be running correctly. Restart the application.
- **Problem**: Forgot Password / Need to Reset.
  - **Context**: As a secure offline system, passwords are stored locally and encrypted.
  - **Solution**: 
    1. Close the application.
    2. Open File Explorer and paste this path: `%APPDATA%\Ndovu POS`
    3. Find and **Delete** the file named `users.db`.
    4. Restart the App. The default credentials will be restored:
       - **Username**: `admin`
       - **Password**: `admin123`
    5. Log in and change your password immediately in **Settings**.

### 4.2 Sale & Payment Issues
- **Problem**: "Confirm Payment" button is greyed out.
  - **Check**: Look at the "Total Entered" vs "Total Due". They must be exactly equal. Even a 1 shilling difference will block the sale.
- **Problem**: Product not showing in the list.
  - **Check**: Go to Dashboard > Stock and ensure the product is assigned the correct category ("Gas" for Gas POS, "Electronics" for Electronics POS).

### 4.3 Printing Issues
- **Problem**: The receipt preview doesn't open.
  - **Check**: Your browser/Electron might be blocking pop-up windows. Ensure "Allow Pop-ups" is enabled in system settings.
- **Problem**: Receipt prints with weird formatting.
  - **Check**: Ensure your printer is set to "Portrait" and "Legal" or "A4" depending on your receipt paper size.

### 4.4 Data & Performance
- **Problem**: App feels "sluggish" or slow to load.
  - **Check**: If there are thousands of sales, the history might take a moment. Ensure no other heavy applications are running on the computer.
- **Problem**: Data didn't save after a crash.
  - **Check**: The system auto-saves every transaction. If a crash occurs during entry, that specific sale might be lost, but previous sales are safe in the database.

---

## 5. Maintenance & Safety

### 5.1 Backing Up Data
Your data is stored in the `server/data/` folder.
- **Daily**: We recommend copying this folder to a USB drive every evening after closing the shop.
- **Files**: Look for `products.db`, `sales.db`, `riders.db`, `expenses.db`, and `users.db`.

### 5.2 Stock Safety
- Always perform a physical count once a week and cross-reference with the **Dashboard > Stock** numbers.
- If they don't match, use the "Update Stock" feature to correct the system.

---

*Thank you for choosing Ndovu POS. For further assistance, contact technical support at 0769572119.*
