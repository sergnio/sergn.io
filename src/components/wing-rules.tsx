import { formatDate } from '#/lib/formatters'
import { BackToListLink } from './back-to-list-link'

/**
 * The version of docs/wings-constitution.md this page was written from. A test
 * fails when the constitution's version moves on, so an amended rule cannot
 * ship without this page being reread against it.
 */
export const wingRulesVersion = {
  version: '2.0.0',
  lastAmended: '2026-11-14',
}

/** docs/wings-constitution.md, in plain language for readers (#98). */
export const WingRules = () => (
  <div className="page-shell wing-rules">
    <nav aria-label="Breadcrumb">
      <ol className="wing-crumbs">
        <li>
          <BackToListLink collection="wings">Wings</BackToListLink>
        </li>
        <li aria-current="page">How wings are ranked</li>
      </ol>
    </nav>

    <header className="wing-rules__intro">
      <h1>How wings are ranked</h1>
      <p className="wing-rules__lead">
        Every wing on the list gets a number and a letter. Here is what each one
        means, and the rules behind them.
      </p>
    </header>

    <div className="rich-text wing-rules__body">
      <section aria-labelledby="rules-number-and-letter">
        <h2 id="rules-number-and-letter">A number and a letter</h2>
        <ul>
          <li>
            The number is a personal ranking, best first. It is a matter of
            taste.
          </li>
          <li>
            The letter is the promise: you will not be disappointed by anything
            in S tier, whatever its number.
          </li>
          <li>
            The two never disagree. The letter follows the ranking, so every S
            ranks above every A, and the number orders wings inside a letter.
          </li>
        </ul>
      </section>

      <section aria-labelledby="rules-wing-first">
        <h2 id="rules-wing-first">The wing comes first</h2>
        <ul>
          <li>
            A wing is judged on eating it: juicy, crispy, tender, and not dry.
          </li>
          <li>
            Size is noted when the wings are smaller or larger than normal. It
            counts against a wing only when it hurts the cooking: dry, rubbery,
            or undercooked inside. Big is fine.
          </li>
          <li>
            The sauce cannot carry a weak wing. A tasty, sugary sauce does not
            make up for a dry or soggy wing.
          </li>
        </ul>
      </section>

      <section aria-labelledby="rules-flavor-and-price">
        <h2 id="rules-flavor-and-price">Flavor decides, price breaks ties</h2>
        <ul>
          <li>
            Flavor counts most. Crunch, juiciness, and size count equally after
            it. Heat counts only as part of flavor.
          </li>
          <li>
            Price only breaks ties between wings that are otherwise even. It
            never lifts a wing past a clearly better one.
          </li>
          <li>
            Service and atmosphere never change a grade or a rank. They go in
            the notes.
          </li>
        </ul>
      </section>

      <section aria-labelledby="rules-s-tier">
        <h2 id="rules-s-tier">The S-tier gate</h2>
        <ul>
          <li>
            A wing needs both a good wing and a good sauce to reach S tier.
            Missing either caps it at A+.
          </li>
          <li>
            A sauce that is not buffalo has to be done really well to pass: not
            overly salty, sugary, or fatty. That is a judgment call.
          </li>
        </ul>
      </section>

      <section aria-labelledby="rules-buffalo">
        <h2 id="rules-buffalo">Buffalo is the benchmark</h2>
        <ul>
          <li>
            Buffalo means the cayenne, vinegar, and butter family of sauces,
            judged by flavor, whatever the menu calls it: Hot, Original Hot,
            Spicy Buffalo, and so on.
          </li>
          <li>
            The main list shows every buffalo wing. A place can have more than
            one, for example two wing types.
          </li>
          <li>
            A place with no buffalo puts its single best wing on the main list,
            marked with an asterisk and explained in a footnote. An asterisk
            wing can still reach S tier.
          </li>
          <li>
            Other flavors stay off the main list. They appear with the other
            wings from the same place.
          </li>
        </ul>
      </section>

      <section aria-labelledby="rules-one-entry">
        <h2 id="rules-one-entry">One entry per wing</h2>
        <ul>
          <li>
            Every flavor and wing type tried is its own entry, with its own
            grade.
          </li>
          <li>
            The same rules grade every entry, whether it is on the main list or
            not.
          </li>
        </ul>
      </section>

      <section aria-labelledby="rules-changes">
        <h2 id="rules-changes">When the rules change</h2>
        <ul>
          <li>
            Every new or edited wing is checked against these rules before it is
            published.
          </li>
          <li>When a rule changes, the wings it affects are re-ranked.</li>
        </ul>
      </section>
    </div>

    <p className="wing-rules__version">
      Rules version {wingRulesVersion.version}, last changed{' '}
      <time dateTime={wingRulesVersion.lastAmended}>
        {formatDate(wingRulesVersion.lastAmended)}
      </time>
      .
    </p>
  </div>
)
