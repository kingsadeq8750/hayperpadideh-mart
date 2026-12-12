
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id            String         @id @default(cuid())
  name          String?
  email         String?        @unique
  password      String?
  role          String         @default("USER")
  tags          String?
  adminNotes    String?
  points        Int            @default(0)
  emailVerified DateTime?
  image         String?
  accounts      Account[]
  sessions      Session[]
  orders        Order[]
  reviews       Review[]
  wishlists     Wishlist[]
  tickets       Ticket[]
  notifications Notification[]
  adminLogs     AdminLog[]
}

model Product {
  id            Int            @id @default(autoincrement())
  name          String
  description   String?
  price         Int
  category      String
  image         String?
  stock         Int            @default(0)
  isActive      Boolean        @default(true)
  createdAt     DateTime       @default(now())
  reviews       Review[]
  wishlists     Wishlist[]
  inventoryLogs InventoryLog[]
  views         ProductView[]
}

model Order {
  id              Int           @id @default(autoincrement())
  customerName    String
  phone           String
  address         String
  total           Int
  discountAmount  Int           @default(0)
  couponCode      String?
  items           Json?
  status          String        @default("جدید")
  customerNotes   String?
  preparationTime String?
  trackingCode    String?
  lat             Float?
  lng             Float?
  feedbackRating  Int?
  feedbackComment String?
  userId          String?
  user            User?         @relation(fields: [userId], references: [id])
  createdAt       DateTime      @default(now())
  transactions    Transaction[]
}

model Transaction {
  id        Int      @id @default(autoincrement())
  orderId   Int
  amount    Int
  status    String   @default("PENDING")
  gateway   String   @default("ZARINPAL")
  refId     String?
  authority String?
  createdAt DateTime @default(now())
  order     Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
}

model Category {
  id       Int        @id @default(autoincrement())
  name     String     @unique
  parentId Int?
  parent   Category?  @relation("SubCategories", fields: [parentId], references: [id], onDelete: SetNull)
  children Category[] @relation("SubCategories")
}

model Review {
  id        Int      @id @default(autoincrement())
  rating    Int
  comment   String?
  userId    String
  productId Int
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
  createdAt DateTime @default(now())

  @@unique([userId, productId])
}

model Wishlist {
  id        Int     @id @default(autoincrement())
  userId    String
  productId Int
  user      User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  product   Product @relation(fields: [productId], references: [id], onDelete: Cascade)

  @@unique([userId, productId])
}

model Coupon {
  id              Int      @id @default(autoincrement())
  code            String   @unique
  discountPercent Int
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
}

model Ticket {
  id        Int           @id @default(autoincrement())
  userId    String
  subject   String
  status    String        @default("باز")
  createdAt DateTime      @default(now())
  user      User          @relation(fields: [userId], references: [id], onDelete: Cascade)
  replies   TicketReply[]
}

model TicketReply {
  id        Int      @id @default(autoincrement())
  ticketId  Int
  senderId  String
  message   String   @db.Text
  createdAt DateTime @default(now())
  ticket    Ticket   @relation(fields: [ticketId], references: [id], onDelete: Cascade)
}

model Notification {
  id        Int      @id @default(autoincrement())
  userId    String
  title     String
  message   String
  isRead    Boolean  @default(false)
  link      String?
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model InventoryLog {
  id           Int      @id @default(autoincrement())
  productId    Int
  changeAmount Int
  type         String
  note         String?
  createdAt    DateTime @default(now())
  product      Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
}

model AdminLog {
  id        Int      @id @default(autoincrement())
  userId    String
  action    String
  details   String?  @db.Text
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model ProductView {
  id        Int      @id @default(autoincrement())
  productId Int
  createdAt DateTime @default(now())
  product   Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
}

model GlobalDiscount {
  id              Int      @id @default(autoincrement())
  title           String
  minAmount       Int
  discountPercent Int
  isActive        Boolean  @default(true)
  createdAt       DateTime @default(now())
}

model Account {
  id                String  @id @default(cuid())
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String? @db.Text
  access_token      String? @db.Text
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String? @db.Text
  session_state     String?
  user              User    @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([provider, providerAccountId])
}

model Session {
  id           String   @id @default(cuid())
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)
}

model VerificationToken {
  identifier String
  token      String   @unique
  expires    DateTime

  @@unique([identifier, token])
}
