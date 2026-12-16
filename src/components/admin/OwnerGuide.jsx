// The owner's guide, shown in the Admin page's Help tab.
// Plain wording for a non-technical store owner. This text ships in the
// public website code, so it holds no personal email addresses.

function H2({ children }) {
  return <h2 className="mt-10 mb-3 font-heading text-2xl font-bold text-forest first:mt-0">{children}</h2>;
}
function H3({ children }) {
  return <h3 className="mt-6 mb-2 font-heading text-lg font-bold text-forest">{children}</h3>;
}
function P({ children }) {
  return <p className="mb-3 leading-relaxed text-forest/90">{children}</p>;
}
function Steps({ items }) {
  return (
    <ol className="mb-3 list-decimal space-y-1.5 pl-6 leading-relaxed text-forest/90">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ol>
  );
}
function Bullets({ items }) {
  return (
    <ul className="mb-3 list-disc space-y-1.5 pl-6 leading-relaxed text-forest/90">
      {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
  );
}
function Table({ head, rows }) {
  return (
    <div className="mb-4 overflow-x-auto rounded-xl border border-stone/15">
      <table className="w-full text-left text-sm">
        <thead className="bg-linen">
          <tr>{head.map((h) => <th key={h} className="px-3 py-2 font-semibold text-forest">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-stone/10">
          {rows.map((row, i) => (
            <tr key={i} className="align-top">
              {row.map((cell, j) => <td key={j} className="px-3 py-2 text-forest/90">{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
const B = ({ children }) => <strong className="font-semibold text-forest">{children}</strong>;
function Warning({ title, children }) {
  return (
    <div role="note" className="mb-6 rounded-2xl border-2 border-amber-400 bg-amber-50 p-5">
      <p className="mb-2 font-heading text-lg font-bold text-amber-900">⚠️ {title}</p>
      <div className="leading-relaxed text-amber-950 [&_strong]:text-amber-950">{children}</div>
    </div>
  );
}

// A screenshot from public/images/help. Click it to open it full size.
// The pictures use made-up orders and customers, never real ones.
function Shot({ src, alt, caption, width, height, narrow = false }) {
  return (
    <figure className={`mb-5 ${narrow ? 'max-w-sm' : ''}`} style={narrow ? undefined : { maxWidth: width }}>
      <a href={`/images/help/${src}`} target="_blank" rel="noreferrer">
        <img src={`/images/help/${src}`} alt={alt} width={width} height={height} loading="lazy"
          className="h-auto w-full rounded-xl border border-stone/20 shadow-sm" />
      </a>
      <figcaption className="mt-1.5 text-xs text-stone">{caption}</figcaption>
    </figure>
  );
}

const SECTIONS = [
  ['glance', 'At a glance'],
  ['sleep', 'Important: keep it awake'],
  ['signin', 'Signing in'],
  ['orders', 'Orders'],
  ['customers', 'Customers'],
  ['products', 'Products'],
  ['suppliers', 'Suppliers'],
  ['store', 'Store details and hours'],
  ['limits', 'How much it holds'],
  ['emails', 'Emails'],
  ['routine', 'Routine checklist'],
  ['safe', 'Keeping it safe'],
  ['problems', 'When something goes wrong'],
];

export default function OwnerGuide() {
  return (
    <section className="rounded-3xl border border-stone/15 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-harvest">Help</p>
      <h1 className="mt-2 font-heading text-3xl font-extrabold text-forest">Owner&apos;s guide</h1>
      <p className="mt-2 mb-6 text-stone">How to run the website day to day. Everything is done by clicking in this Admin page.</p>

      <nav className="mb-8 flex flex-wrap gap-2" aria-label="Guide sections">
        {SECTIONS.map(([id, label]) => (
          <a key={id} href={`#guide-${id}`} className="rounded-full border border-stone/20 px-3 py-1 text-xs font-semibold text-forest hover:border-harvest">{label}</a>
        ))}
      </nav>

      <div className="max-w-3xl">
        <div id="guide-glance" />
        <H2>At a glance</H2>
        <P>The website looks after itself. Customers browse, place Click &amp; Collect orders and get emails automatically. Your jobs are short and all happen here in the Admin page.</P>
        <Table
          head={['Job', 'How often', 'Time it takes']}
          rows={[
            ['Check new orders and update their status', 'Every day the store is open', 'A few minutes'],
            ['Add, change or remove products', 'When your range changes', '2–5 minutes per product'],
            ['Change opening hours or mark a holiday closure', 'When needed', '2 minutes'],
            ['Update supplier stories', 'Now and then', '5 minutes'],
          ]}
        />
        <P>Customers <B>pay at the counter</B> when they collect. The website never takes payments or card details.</P>

        <div id="guide-sleep" />
        <Warning title="Important: the website's database falls asleep if nobody uses it for a week">
          <p className="mb-3">Your products, suppliers, orders and store details are kept in a free database service (Supabase). If nobody uses the website for about <B>7 days</B>, the database is <B>paused</B> to save resources.</p>
          <p className="mb-3"><B>What you&apos;d see:</B> the website still opens, but the products and suppliers are gone, the order page has nothing to choose, and you can&apos;t sign in to this Admin page. <B>Nothing is lost.</B> Everything comes back once the database is restored.</p>
          <Shot src="asleep.png" width={715} height={240}
            alt="The order page showing only the words Loading products, with no products listed"
            caption="The tell-tale sign: the order page says “Loading products…” and never finishes." />

          <p className="mb-3"><B>How to prevent it:</B> sign in to this Admin page <B>at least once a week</B>. It only takes a moment. Customers visiting the website also count, but search engines and other automatic visitors don&apos;t, so don&apos;t rely on them.</p>
          <p><B>If it happens:</B> contact Jim straight away. Only Jim can restore it, and it takes a few minutes.</p>
        </Warning>

        <div id="guide-signin" />
        <H2>Signing in</H2>
        <Steps items={[
          <>Go to <B>pegasusgeneralstore.co.nz/admin</B>. Bookmark it: the Admin page has no link on the public website.</>,
          <>Type your email and password and click <B>Sign in</B>.</>,
          <>The Admin page opens with these tabs along the top: <B>Products</B>, <B>Suppliers</B>, <B>Store</B>, <B>Orders</B>, <B>Customers</B>, <B>Email notifications</B>, <B>Change Password</B> and <B>Help</B> (this guide).</>,
        ]} />
        <H3>First time: change your password</H3>
        <P>Jim will give you a temporary password. The first time you sign in, replace it with your own:</P>
        <Steps items={[
          <>Click the <B>Change Password</B> tab.</>,
          <>Type your new password in <B>New password</B> and again in <B>Confirm new password</B>. It needs at least 8 characters.</>,
          <>Click <B>Update password</B>. You&apos;ll see <B>Password updated successfully</B>.</>,
          'Use the new password from now on. Keep it somewhere safe, such as a password manager or a note at home, never at the counter.',
        ]} />
        <P>When you&apos;ve finished, click <B>Sign out</B> at the top right, especially on a shared computer.</P>
        <H3>Checking your changes on the website</H3>
        <P>While you&apos;re signed in, click <B>Back to storefront</B> to see the website as customers do. The menu at the top then shows an <B>Admin</B> link that brings you straight back here.</P>

        <div id="guide-orders" />
        <H2>Click &amp; Collect orders</H2>
        <P>When a customer places an order, you get an email straight away. The order also appears in the <B>Orders</B> tab marked <B>pending</B>. Your job is to move each order along by changing its status. Every change sends the customer an email automatically.</P>
        <H3>Handling an order</H3>
        <Steps items={[
          <>Open the <B>Orders</B> tab. Click <B>Refresh</B> to see the newest orders.</>,
          <>Find the order by its reference (it starts <B>PGS-</B>), the customer&apos;s name or the collection date and time.</>,
          <>Read the items and any <B>Note</B> from the customer.</>,
          <>In the <B>Update</B> box on the right of that order, choose the new status. It saves straight away. You don&apos;t need to press Save.</>,
          'Repeat as the order moves along.',
        ]} />
        <Shot src="orders.png" width={1208} height={625}
          alt="The Orders tab: a list of orders with the Refresh button, a status box and a red Delete button outlined in red"
          caption="The Orders tab, with made-up orders. Outlined in red: the Refresh button (top right), the Update box where you choose a new status, and the Delete button that appears under a cancelled order." />
        <H3>What each status means</H3>
        <Table
          head={['Status', 'Use it when', "The customer's email says"]}
          rows={[
            ['pending', 'Set automatically when the order arrives', '(They already got their order confirmation)'],
            ['confirmed', "You've seen the order and can fill it", "Your order is confirmed; we'll tell you when it's ready"],
            ['ready', 'The order is packed and waiting at the counter', 'Your order is ready; bring your reference and pay at the counter'],
            ['collected', 'The customer has picked up and paid', 'Thanks for collecting your order'],
            ['cancelled', "You can't fill it, or the customer cancelled", "Your order has been cancelled; call us if this wasn't expected"],
          ]}
        />
        <P>The usual path is <B>pending → confirmed → ready → collected</B>. You can skip <B>confirmed</B> for a quick order.</P>
        <H3>Good to know</H3>
        <Bullets items={[
          <><B>An item you don&apos;t have:</B> phone the customer (their number is on the order) before you cancel, or offer a swap.</>,
          <><B>Choose carefully:</B> each change emails the customer, so pick the right status the first time.</>,
          <><B>No email:</B> if an order has no customer email, the status still saves, and a message says no email was sent.</>,
          <><B>Customers can&apos;t choose a past time:</B> pickup times run from 8:00 AM to 5:30 PM, New Zealand time. Orders for today need at least 30 minutes&apos; notice.</>,
          <><B>Removing an order:</B> first set it to <B>cancelled</B>. A red <B>Delete</B> button then appears under its status. Click it, then <B>OK</B>. This removes the order for good and sends no email. Only cancelled orders can be deleted, so a live order can&apos;t be removed by accident.</>,
        ]} />

        <div id="guide-customers" />
        <H2>Customers and how the store is doing</H2>
        <P>The <B>Customers</B> tab shows how the website is doing and who has ordered or created an account. Click <B>Refresh</B> for the latest.</P>
        <Shot src="customers.png" width={1208} height={849}
          alt="The Customers tab: number boxes for the last 7 days, last 30 days and all time, then a list of customers"
          caption="The Customers tab, with made-up customers. The boxes at the top show how the store is doing; the list below shows who has ordered." />
        <H3>The numbers at the top</H3>
        <Bullets items={[
          <><B>Last 7 days, last 30 days, all time:</B> how many orders came in (cancelled ones aren&apos;t counted) and how much money was collected.</>,
          <><B>Collected</B> counts only orders marked <B>collected</B>, because customers pay at the counter. Keep order statuses up to date and these numbers stay right.</>,
          <><B>Waiting now:</B> orders that are pending, confirmed or ready.</>,
          <><B>Customer accounts:</B> how many people created an account on the website.</>,
        ]} />
        <H3>The customer list</H3>
        <P>Each line shows a customer&apos;s name, email and phone, whether they have an account, how many orders they&apos;ve placed, how much they&apos;ve spent and their last order. People who ordered without an account show as <B>No account (ordered as a guest)</B>. Type in the search box to find someone by name, email or phone.</P>
        <H3>Deleting a customer&apos;s account</H3>
        <P>If a customer asks to be removed, click <B>Delete account</B> on their line, then <B>OK</B>. They can no longer sign in. Their past orders stay, so your sales numbers don&apos;t change. This can&apos;t be undone. To remove an order too, cancel and delete it in the <B>Orders</B> tab.</P>

        <div id="guide-products" />
        <H2>Products</H2>
        <P>The <B>Products</B> tab is the list customers see. Products ticked <B>Available for click &amp; collect</B> also appear on the order page. The left side is a form for adding or editing a product, and the right side lists every product.</P>
        <H3>Adding a product</H3>
        <Steps items={[
          <>Open the <B>Products</B> tab.</>,
          <>Fill in the form on the left: <B>Product name</B> (required), a short <B>Description</B>, <B>Price (NZD)</B> (required, numbers only, for example 12.50), <B>Category</B> and <B>Supplier</B> if it&apos;s local.</>,
          <><B>Photo (optional):</B> click the box under <B>Upload image</B> and choose a photo from your computer or phone. Wait for &quot;Image uploaded&quot;. The <B>Image URL</B> box fills in by itself, so leave it as it is.</>,
          <>Tick <B>Available for click &amp; collect</B> if customers can pre-order it.</>,
          <>Click <B>Add product</B>. A green message confirms it was saved.</>,
        ]} />
        <Shot src="product-form.png" width={518} height={873} narrow
          alt="The New product form with the Upload image box and the Available for click and collect tick box outlined in red"
          caption="The New product form. Outlined in red: where to add a photo, and the tick that puts the product on the order page." />
        <H3>Changing a product</H3>
        <Steps items={[
          <>In the list on the right, click the <B>pencil</B> next to the product.</>,
          'Its details fill the form on the left. Change what you need, such as the price.',
          <>Click <B>Save changes</B>, or <B>Cancel</B> to leave it as it was.</>,
        ]} />
        <H3>Removing a product</H3>
        <P>Click the <B>bin</B> next to the product, then <B>OK</B> to confirm. This can&apos;t be undone, so if an item is only out of stock for a while, it&apos;s better to untick <B>Available for click &amp; collect</B> instead.</P>
        <H3>Tips</H3>
        <Bullets items={[
          <><B>Photos:</B> landscape photos look best. Phone photos are fine.</>,
          <><B>No alcohol:</B> the store doesn&apos;t sell it, so don&apos;t add any.</>,
          <><B>Check your work:</B> after a change, look at the live site to see it as customers do.</>,
        ]} />

        <div id="guide-suppliers" />
        <H2>Suppliers</H2>
        <P>The <B>Suppliers</B> tab holds the local makers shown in the website&apos;s Suppliers section. It works just like Products: a form on the left, the list on the right.</P>
        <Bullets items={[
          <><B>Add:</B> fill in <B>Name</B> (required), <B>Location</B>, a short <B>Description</B> of what they&apos;re known for, and a <B>Product summary</B>. You can add a photo with <B>Upload image</B>. Then click the add button.</>,
          <><B>Change:</B> click the <B>pencil</B> next to the supplier, edit the details and save.</>,
          <><B>Remove:</B> click the <B>bin</B>, then <B>OK</B>. This can&apos;t be undone.</>,
        ]} />
        <P>A good supplier story is two or three friendly sentences. Customers like knowing who makes their food and where.</P>

        <div id="guide-store" />
        <H2>Store details and hours</H2>
        <P>The <B>Store</B> tab controls the address, phone, email and opening hours shown on the website, and the <B>Open now / Closed</B> sign on the home page. After any change, click <B>Save store settings</B> at the bottom.</P>
        <H3>Changing opening hours</H3>
        <P>Each row (Monday – Friday, Saturday, Sunday) has three boxes:</P>
        <Steps items={[
          <><B>The wording customers see</B>, for example &quot;7:00 AM – 8:00 PM&quot;.</>,
          <><B>Opening hour</B> in 24-hour time, for example <B>7</B>.</>,
          <><B>Closing hour</B> in 24-hour time, for example <B>20</B> for 8 PM.</>,
        ]} />
        <P>The two numbers drive the Open now / Closed sign, so change them along with the wording. 24-hour time is the hour plus 12 after midday: 6 PM is 18 and 8 PM is 20.</P>
        <H3>Holidays and unexpected closures</H3>
        <P>Use <B>Current status</B>:</P>
        <Bullets items={[
          <><B>Auto:</B> the normal setting. The sign follows your opening hours, in New Zealand time.</>,
          <><B>Closed (override):</B> the sign shows <B>Closed</B> whatever the hours say. Use it for public holidays, a closure or an emergency.</>,
          <><B>Open (override):</B> the sign shows <B>Open now</B>. Use it for special late openings.</>,
        ]} />
        <Shot src="store-status.png" width={718} height={90}
          alt="The Current status box in the Store tab, set to Auto, outlined in red"
          caption="Current status, in the Store tab below the social media links. Click it to choose Auto, Open or Closed." />
        <P><B>Set it back to Auto</B> when the store reopens normally, or the sign will stay stuck.</P>
        <H3>Social media links</H3>
        <P>The Facebook, Instagram and TikTok buttons in the Contact section of the home page come from the <B>Social media links</B> boxes.</P>
        <Steps items={[
          "In a browser, open your store's Facebook (or Instagram or TikTok) page.",
          <>Copy the address from the address bar at the top. It starts with <B>https://</B>.</>,
          <>Paste it into the matching box in the <B>Store</B> tab.</>,
          <>Click <B>Save store settings</B>. The button appears on the home page.</>,
        ]} />
        <Shot src="store-social.png" width={718} height={232}
          alt="The three social media link boxes in the Store tab, outlined in red. The Facebook box holds a full web address starting with https"
          caption="The social media link boxes. The first shows what a correct link looks like; the empty ones show no button on the website." />
        <P>Leave a box empty to hide that button, for example if the store has no TikTok account. A link that doesn&apos;t start with https:// isn&apos;t accepted, and a message explains why.</P>
        <H3>Leave these alone</H3>
        <P><B>Map latitude</B> and <B>Map longitude</B> place the pin on the map. They&apos;re already correct for 60 Pegasus Main Street.</P>

        <div id="guide-limits" />
        <H2>How much the website holds</H2>
        <P>There&apos;s plenty of room. The store has about 10 products today.</P>
        <Table
          head={['Where', 'Shows up to']}
          rows={[
            ['Order page (Click & Collect)', '200 products'],
            ["Website's Suppliers section", '100 suppliers'],
            ['This Admin page', '400 products and 400 suppliers'],
            ['The chat assistant', 'Knows up to 100 products and 100 suppliers'],
          ]}
        />
        <P>If you ever get close to 200 products, tell Jim and the numbers can be raised. Photos are fine at normal phone sizes.</P>

        <div id="guide-emails" />
        <H2>Emails</H2>
        <P>The website sends all its emails from <B>orders@pegasusgeneralstore.co.nz</B>. You don&apos;t need to do anything to send them.</P>
        <Table
          head={['Email', 'Who gets it', 'When']}
          rows={[
            ['New Click & Collect order', 'Everyone ticked for new orders and website messages', 'Each time a customer orders'],
            ['Order confirmation', 'The customer', 'Each time a customer orders'],
            ['Status update', 'The customer', "Each time you change an order's status"],
            ['Contact form message', 'Everyone ticked for new orders and website messages', 'When someone uses the form on the website'],
            ['Monday reminder', 'Everyone ticked for the Monday reminder', 'Every Monday morning'],
          ]}
        />
        <H3>Choosing who gets the store&apos;s emails</H3>
        <P>The <B>Email notifications</B> tab lists everyone who gets emails about the store. Only admins can see it.</P>
        <Bullets items={[
          <><B>Add someone:</B> type their email address under <B>Add a person</B>, tick what they should get and click <B>Add person</B>.</>,
          <><B>Change what they get:</B> tick or untick <B>New orders and website messages</B> or <B>Monday reminder</B> next to their address. It saves straight away.</>,
          <><B>Remove someone:</B> click <B>Remove</B>, then <B>OK</B>.</>,
          <><B>Changes apply from the next email.</B> Check the spelling of a new address: a wrong one means the emails never arrive.</>,
          <><B>Somebody must always get new orders,</B> so the website won&apos;t let you remove or untick the last person.</>,
        ]} />
        <P>Being on this list doesn&apos;t let someone sign in to Admin. Ask Jim if they need their own sign-in.</P>
        <H3>Replying</H3>
        <Bullets items={[
          <><B>To an order or contact email:</B> click <B>Reply</B> in Gmail and it goes straight to the customer.</>,
          <><B>When a customer replies to their emails:</B> the reply comes to your Gmail only, not to everyone on the list.</>,
          <><B>Email sent to orders@pegasusgeneralstore.co.nz</B> is forwarded to the store&apos;s Gmail, so a reply sent there isn&apos;t lost. Check that inbox now and then.</>,
        ]} />
        <P>If order emails ever land in Spam, open one and click <B>Not spam</B>. Gmail learns after that.</P>

        <div id="guide-routine" />
        <H2>Routine checklist</H2>
        <H3>Every day the store is open</H3>
        <Bullets items={[
          <>Check your email, or the <B>Orders</B> tab, for new orders.</>,
          <>Move each order along: <B>confirmed</B>, then <B>ready</B> when it&apos;s packed, then <B>collected</B> when it&apos;s picked up.</>,
          <>Before closing, check that no <B>ready</B> order is still waiting to be collected. Phone the customer if needed.</>,
        ]} />
        <H3>Every week</H3>
        <Bullets items={[
          <><B>Sign in to this Admin page at least once.</B> This keeps the database awake (see the warning at the top of this guide).</>,
          <>Look over the <B>Products</B> list. Untick anything you can&apos;t supply right now, and check the prices.</>,
          'Open the website on your phone to check it looks right.',
        ]} />
        <H3>Every month, or as needed</H3>
        <Bullets items={[
          'Add new products and suppliers, with photos.',
          <>Before public holidays, plan to set <B>Current status</B> to <B>Closed</B>, and back to <B>Auto</B> afterwards.</>,
        ]} />

        <div id="guide-safe" />
        <H2>Keeping it safe</H2>
        <H3>Your password</H3>
        <Bullets items={[
          <><B>Pick a strong one:</B> at least 8 characters. A short phrase is easy to remember and hard to guess, for example three unrelated words.</>,
          <><B>To change it:</B> open the <B>Change Password</B> tab, type the new password twice and click <B>Update password</B>.</>,
          <><B>Keep it to yourself:</B> don&apos;t share it or write it where customers can see it. If staff need to help, ask Jim about giving them their own sign-in.</>,
          <><B>If you forget it:</B> the sign-in page has no &quot;forgot password&quot; link, so contact Jim and he can reset it.</>,
        ]} />
        <H3>The accounts behind the website</H3>
        <P>Four online services keep the website running. Jim set them up and looks after them, and you don&apos;t need to sign in to any of them.</P>
        <Table
          head={['Service', 'What it does']}
          rows={[
            ['Cloudflare', 'Hosts the website and the pegasusgeneralstore.co.nz address'],
            ['Supabase', 'Stores products, suppliers, orders and store details'],
            ['GitHub', "Holds the website's code"],
            ['Resend', "Sends the website's emails"],
          ]}
        />
        <H3>Watch out for scams</H3>
        <P>If an email says one of these services needs you to &quot;verify&quot;, pay or sign in, don&apos;t click its links. Forward it to Jim first. Real website changes never need you to type passwords into an email link.</P>

        <div id="guide-problems" />
        <H2>When something goes wrong</H2>
        <P>Most problems are fixed by signing out, signing back in and trying again.</P>
        <Table
          head={['What you see', 'What to do']}
          rows={[
            ["“The status couldn't be saved”", 'Sign out, sign in again and retry.'],
            ["A new order isn't in the Orders tab", 'Click Refresh, or reload the page.'],
            ['“Status saved, but no email was sent”', 'The order has no customer email. Phone them if they need to know.'],
            ['The Open now / Closed sign is wrong', 'Check Current status is Auto and the hour numbers are right in the Store tab.'],
            ["A photo won't upload", 'Sign out and in again, then try a smaller photo saved as a JPG.'],
            ['No order emails for a long time', 'Check your Spam folder, then the Orders tab, then that your address is ticked in Email notifications. If orders are there but no emails arrived, tell Jim.'],
            ["The website won't open at all", "Try another device or network. If it's still down, tell Jim."],
            ["Products and suppliers have vanished, or you can't sign in", 'The database has probably been paused after a quiet week. Nothing is lost. Contact Jim straight away to restore it.'],
          ]}
        />
        <P><B>Who to ask:</B> Jim. When you contact him, say what you were doing, what you expected and what happened. A screenshot or phone photo of the screen helps a lot.</P>
      </div>
    </section>
  );
}
