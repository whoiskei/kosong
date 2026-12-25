// Plain-English note on what Kosong keeps, for organisers and for friends opening a link.
export function Privacy() {
  const back = () => (window.history.length > 1 ? window.history.back() : (window.location.href = '/#/'));
  return (
    <div className="screen">
      <div className="topbar">
        <button className="iconbtn" aria-label="Back" onClick={back} style={{ fontSize: 22 }}>‹</button>
      </div>
      <div className="plain" style={{ fontSize: 16, lineHeight: 1.5 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.02em', margin: '0 0 8px' }}>Your data in Kosong</h1>
        <p className="muted" style={{ margin: '0 0 20px' }}>Kosong is still being tested. This is what it keeps, in plain words.</p>

        <h2 style={{ fontSize: 17, margin: '20px 0 6px' }}>On your phone</h2>
        <p style={{ margin: 0 }}>Your name, your PayNow number and your tabs are kept in this browser. Clearing the browser's data removes them.</p>

        <h2 style={{ fontSize: 17, margin: '20px 0 6px' }}>Online, once you send a tab</h2>
        <p style={{ margin: 0 }}>
          To make each friend's link work, Kosong saves what their page shows: the tab name and place, the names you typed, each person's amount and
          what they had, and your name and PayNow number. It also saves the time a friend taps "I've paid", so you can see it. This is stored with
          Cloudflare, the company that runs Kosong's servers.
        </p>

        <h2 style={{ fontSize: 17, margin: '20px 0 6px' }}>Who can see it</h2>
        <p style={{ margin: 0 }}>
          Anyone with a friend's link can open that friend's page. Links are random and hard to guess, but treat them like the group chat itself:
          share them only with the people on the tab.
        </p>

        <h2 style={{ fontSize: 17, margin: '20px 0 6px' }}>How long</h2>
        <p style={{ margin: 0 }}>
          A tab and its links are deleted automatically 90 days after the tab was last changed. Deleting a tab in the app also deletes it online, as long as you're connected at the time.
        </p>

        <h2 style={{ fontSize: 17, margin: '20px 0 6px' }}>What Kosong never takes</h2>
        <p style={{ margin: 0 }}>
          No bank logins, no card details, no accounts, no ads and no tracking. Payments happen in your own bank app; Kosong never touches the money.
          Cloudflare keeps short-lived technical records, such as the address a request came from, to run the service and stop spam. The font comes from Google Fonts, so Google sees that your browser asked for it.
        </p>
      </div>
    </div>
  );
}
