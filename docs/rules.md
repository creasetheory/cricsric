# CricSric scoring rules and logic

These follow the [MCC Laws, 2026 edition](https://www.lords.org/lords/news-stories/mcc-announces-new-edition-of-laws-from-1-october-2026) with common limited-overs additions such as free hit. Your tournament's own playing conditions override them.

## Ball record

Store each ball with `runsBat`, `wides`, `noBalls`, `byes`, `legByes`, `penalty`, `ranRuns`, `boundary` (`4`, `6` or `none`), `wicket` (`type`, `player out`, `fielder`), `striker`, `non-striker` and `bowler`. `wides` includes the one-run penalty plus anything run.

| Delivery | Legal ball | Batter faces it | Charged to bowler | Possible dismissals |
| --- | --- | --- | --- | --- |
| Normal | Yes | Yes | Bat runs | All |
| Wide | No | No | All wide runs | Run out, stumped, hit wicket, obstructing |
| No ball | No | Yes | Penalty and bat runs | Run out, obstructing, hit twice |
| Bye or leg bye | Yes | Yes | Nothing | Run out, obstructing |
| Free hit | As bowled | As bowled | As bowled | Same as no ball |
| 5 penalty runs | Not a delivery | No | Nothing | None |

## Logic

- **Total:** `runsBat + wides + noBalls + byes + legByes + penalty`.
- **Over:** ends after 6 legal balls (or the configured balls per over). Show it as `overs.balls` (`4.3` means 27 balls in 6-ball overs).
- **Strike:** swap if `ranRuns` is odd. Swap again at the end of the over. Boundaries that were not run do not swap.
- **Free hit:** follows every no ball, and stays on if that delivery is a wide or no ball.
- **Wickets:** bowler gets bowled, caught, LBW, stumped and hit wicket. Not run out, obstructing, hit twice, timed out or retired out.
- **New batter:** after a catch the new batter takes strike, unless the over has ended. After a run out, ask the scorer who is on strike.
- **Retirements:** retired hurt is not a wicket and the player may return. Retired out is a wicket.
- **Bowler:** no two overs in a row; default limit is overs divided by 5, rounded up. A replacement may finish an injured bowler's over.
- **Maiden:** a full over with no runs charged to the bowler.
- **Innings ends:** wickets reach players minus 1, overs are done, or the target is reached. With last man stands, wickets must equal players.
- **Result:** target is first innings plus 1. A chasing win is by wickets in hand, with balls left; a defending win is by runs. Level scores mean a super over or a tie.

## Formulas

| Stat | Formula |
| --- | --- |
| Strike rate | `batter runs x 100 / balls faced` |
| Economy | `bowler runs x 6 / legal balls` |
| Current run rate | `total x 6 / legal balls` |
| Required run rate | `runs needed x 6 / balls left` |
| Net run rate | `(runs for / overs faced) minus (runs against / overs bowled)`; a side bowled out counts its full overs |

Show a dash when the divisor is zero. Do the maths in balls, never in decimal overs. The `6` in these formulas is for standard overs.
