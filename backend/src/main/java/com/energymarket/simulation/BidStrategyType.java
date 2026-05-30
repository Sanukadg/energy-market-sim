package com.energymarket.simulation;

public enum BidStrategyType {
    /** Bid at average energy cost (competitive baseline). */
    MARGINAL_COST,
    /** Bid at cost × (1 + markup), default 15%. */
    MARKUP,
    /** Bid at plant's historical average bid rate. */
    HISTORICAL,
    /** Bid below historical rate to increase acceptance (10% shade). */
    STRATEGIC
}
